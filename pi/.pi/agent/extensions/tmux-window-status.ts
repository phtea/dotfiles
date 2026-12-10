import { execFile } from "node:child_process";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const colors = {
	idle: "",
	running: "#61aeee",
	ready: "#e5c07b",
	waiting: "#c678dd",
	dontForget: "#e5a000",
};

const ownerOption = "@pi_window_owner";
const colorOption = "@pi_window_color";
const labelOption = "@pi_window_label";
const agentsOptions = [
	{ color: colors.running, option: "@pi_agents_running" },
	{ color: colors.waiting, option: "@pi_agents_waiting" },
	{ color: colors.ready, option: "@pi_agents_ready" },
];

function tabLabel(name: string | undefined): string {
	return (name ?? "")
		.replace(/\s+/gu, " ")
		.replace(/[\p{Cc}\p{Bidi_Control}]/gu, "")
		.replace(/#(?=\[)/g, "＃") // Prevent tmux status style markup in the label.
		.trim();
}

export default function (pi: ExtensionAPI) {
	const pane = process.env.TMUX_PANE;
	const socket = process.env.TMUX?.match(/^(.*),\d+,\d+$/)?.[1];
	if (!socket || !pane || !/^%\d+$/.test(pane) || !process.stdin.isTTY || !process.stdout.isTTY) return;

	const tmux = (...args: string[]) => new Promise<string | undefined>((resolve) => {
		execFile("tmux", ["-S", socket, ...args], { timeout: 1000 }, (error, stdout) => {
			resolve(error ? undefined : stdout.replace(/\n$/, ""));
		});
	});

	let windowId: string | undefined;
	let phase: "idle" | "running" | "ready" = "idle";
	let waiting = false;
	let dontForget = false;
	let pending = Promise.resolve();
	let label = "";
	let lastLabel: string | undefined;
	// Subagents run in this process but outside the parent's agent run, so the window
	// would fall back to gray while they keep working. Track them to stay blue.
	const subagents = new Set<string>();
	async function syncAgents() {
		const listing = await tmux("list-windows", "-a", "-F", "#{@pi_window_color}");
		if (listing === undefined) return;
		const counts = agentsOptions.map(({ color }) => listing.split(color).length - 1);
		await Promise.all(
			agentsOptions.map(async ({ option }, index) => {
				const next = counts[index] > 0 ? String(counts[index]) : "";
				const current = await tmux("show-options", "-gqv", option);
				if ((current ?? "").trim() === next) return;
				await (counts[index] > 0
					? tmux("set-option", "-gq", option, next)
					: tmux("set-option", "-gqu", option));
			}),
		);
	}

	function render() {
		const id = windowId;
		if (!id) return;
		const busy = phase === "running" || subagents.size > 0;
		const color = dontForget && !waiting && !busy
			? colors.dontForget
			: colors[waiting ? "waiting" : busy ? "running" : phase];
		const nextLabel = label;
		pending = pending.then(async () => {
			// Dedup against tmux, not a cache: the select-window hook clears the color behind
			// our back, and a stale cache would swallow the next write.
			const current = await tmux("show-options", "-wqv", "-t", id, colorOption);
			if ((current ?? "").trim() !== color) {
				await (color
					? tmux("set-option", "-w", "-t", id, colorOption, color)
					: tmux("set-option", "-wqu", "-t", id, colorOption));
			}
			if (lastLabel !== nextLabel) {
				// The config strips the sentinel. It keeps a trailing semicolon literal.
				const result = nextLabel
					? await tmux("set-option", "-w", "-t", id, "--", labelOption, `${nextLabel}!`)
					: await tmux("set-option", "-wqu", "-t", id, labelOption);
				if (result !== undefined) lastLabel = nextLabel;
			}
			await syncAgents();
		});
		return pending;
	}

	function pidAlive(pid: string | undefined) {
		const value = Number(pid);
		if (!Number.isInteger(value) || value <= 0) return false;
		try {
			process.kill(value, 0);
			return true;
		} catch (error) {
			// EPERM means the pid exists but belongs to someone else.
			return (error as { code?: string }).code === "EPERM";
		}
	}

	pi.on("session_start", async (_event, ctx) => {
		if (ctx.mode !== "tui") return;
		const id = await tmux("display-message", "-p", "-t", pane, "#{window_id}");
		if (!id || !/^@\d+$/.test(id)) return;

		// In a split window, only one Pi instance controls the window tab. A dead owner must
		// not freeze it: reclaim the tab when the recorded pid is gone.
		const owner = String(process.pid);
		await tmux("set-option", "-woq", "-t", id, ownerOption, owner);
		let held = await tmux("show-options", "-wqv", "-t", id, ownerOption);
		if (held !== owner && !pidAlive(held)) {
			await tmux("set-option", "-wq", "-t", id, ownerOption, owner);
			held = await tmux("show-options", "-wqv", "-t", id, ownerOption);
		}
		if (held !== owner) return;

		windowId = id;
		label = tabLabel(pi.getSessionName());
		await render();
	});

	pi.on("session_info_changed", (event) => {
		label = tabLabel(event.name);
		return render();
	});
	pi.on("agent_start", async () => {
		phase = "running";
		dontForget = false;
		return render();
	});
	pi.on("agent_settled", async (event) => {
		phase = event.aborted ? "idle" : "ready";
		// A window the user already sees goes gray, as if the answer was read.
		if (phase === "ready" && windowId) {
			const active = await tmux("display-message", "-p", "-t", windowId, "#{window_active}");
			if (active === "1") phase = "idle";
		}
		return render();
	});
	pi.on("ui_prompt_start", () => {
		waiting = true;
		return render();
	});
	pi.on("ui_prompt_end", () => {
		waiting = false;
		return render();
	});

	// Subagent lifecycle published by pi-subagents. Every started agent ends with
	// completed or failed; disposed clears the rest when the session shuts down.
	const trackSubagent = (data: unknown, active: boolean) => {
		const id = (data as { id?: unknown } | undefined)?.id;
		if (typeof id === "string" && id) {
			if (active) subagents.add(id);
			else subagents.delete(id);
		}
		return render();
	};
	pi.events.on("subagents:started", (data) => trackSubagent(data, true));
	pi.events.on("subagents:completed", (data) => trackSubagent(data, false));
	pi.events.on("subagents:failed", (data) => trackSubagent(data, false));
	pi.events.on("subagents:disposed", () => {
		subagents.clear();
		return render();
	});

	pi.on("session_shutdown", async () => {
		const id = windowId;
		windowId = undefined;
		if (!id) return;
		await pending;
		await tmux(
			"set-option", "-wqu", "-t", id, colorOption, ";",
			"set-option", "-wqu", "-t", id, labelOption, ";",
			"set-option", "-wqu", "-t", id, ownerOption,
		);
		await syncAgents();
	});

	pi.registerCommand("dont-forget", {
		description: "Mark the tmux window as 'don't forget' until the next request",
		async handler(_args, ctx) {
			dontForget = true;
			await render();
			ctx.ui.notify("Window marked: don't forget", "info");
		},
	});
}
