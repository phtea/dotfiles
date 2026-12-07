import { execFile } from "node:child_process";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

// Mirror the session execution directory (maintained by the session-workspace
// extension) into a tmux pane option so tmux can open new panes there. The
// prefix-g binding in tmux.conf reads it:
//   bind g run-shell 'dir=$(tmux show-options -p -q -v -t "#{pane_id}" @pi_pane_cwd); ...'
//
// The pane option always holds the latest directory the session is working in
// (worktree, changed cwd), not the shell's starting directory. It is cleared
// when the session shuts down; a stale option from a crashed session is safe
// because the binding verifies the directory still exists.
const ENTRY = "session-workspace:v1";
const OPTION = "@pi_pane_cwd";
const SWITCH_TOOLS = new Set(["change_dir", "worktree_switch", "worktree_create"]);

export default function (pi: ExtensionAPI) {
	const pane = process.env.TMUX_PANE;
	const socket = process.env.TMUX?.match(/^(.*),\d+,\d+$/)?.[1];
	if (!socket || !pane || !/^%\d+$/.test(pane) || !process.stdin.isTTY) return;

	const tmux = (...args: string[]) => new Promise<void>((resolve) => {
		execFile("tmux", ["-S", socket, ...args], { timeout: 1000 }, () => resolve());
	});

	function currentCwd(ctx: ExtensionContext): string | undefined {
		const origin = ctx.sessionManager.getCwd();
		for (const entry of [...ctx.sessionManager.getEntries()].reverse()) {
			if (entry.type !== "custom" || entry.customType !== ENTRY) continue;
			const data = entry.data as { origin?: string; current?: string } | undefined;
			if (data?.origin === origin && typeof data.current === "string") return data.current;
		}
		return origin;
	}

	// A subagent owns the pane's directory while it works: it publishes its own cwd and
	// this session stays quiet, so the option holds the agent that is actually working
	// instead of whichever session happened to write last.
	const subagents = new Set<string>();
	let last: string | undefined;
	let sessionCtx: ExtensionContext | undefined;
	function publish(ctx: ExtensionContext, force = false) {
		sessionCtx = ctx;
		if (subagents.size > 0 && !force) return;
		let dir: string | undefined;
		try { dir = currentCwd(ctx); }
		catch { return; }
		if (!dir || (dir === last && !force)) return;
		last = dir;
		void tmux("set-option", "-pq", "-t", pane, OPTION, dir);
	}

	function track(data: unknown, active: boolean) {
		const id = (data as { id?: unknown } | undefined)?.id;
		if (typeof id !== "string" || !id) return;
		if (active) {
			subagents.add(id);
			return;
		}
		subagents.delete(id);
		// Hand the directory back once the last subagent is gone.
		if (subagents.size === 0 && sessionCtx) publish(sessionCtx, true);
	}
	pi.events.on("subagents:started", (data) => track(data, true));
	pi.events.on("subagents:completed", (data) => track(data, false));
	pi.events.on("subagents:failed", (data) => track(data, false));
	pi.events.on("subagents:disposed", () => {
		subagents.clear();
		if (sessionCtx) publish(sessionCtx, true);
	});

	// session_start covers resume (the journal already holds the last
	// selection); tool_execution_end covers in-run switches; agent_settled and
	// ui_prompt_start cover /cwd and /worktree commands and restore ordering.
	pi.on("session_start", (_event, ctx) => { publish(ctx); });
	pi.on("tool_execution_end", (event, ctx) => { if (SWITCH_TOOLS.has(event.toolName)) publish(ctx); });
	pi.on("agent_settled", (_event, ctx) => { publish(ctx); });
	pi.on("ui_prompt_start", (_event, ctx) => { publish(ctx); });
	pi.on("session_shutdown", () => { void tmux("set-option", "-pq", "-t", pane, OPTION); });
}
