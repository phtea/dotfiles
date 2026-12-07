import { stripVTControlCharacters } from "node:util";
import {
	AssistantMessageComponent,
	BashExecutionComponent,
	InteractiveMode,
	rawKeyHint,
	ToolExecutionComponent,
	TreeSelectorComponent,
	VERSION,
	type ExtensionAPI,
	type SessionEntry,
	type SessionManager,
} from "@earendil-works/pi-coding-agent";
import { type Component, Container, matchesKey, ScrollView, Spacer, truncateToWidth, TuiAltScreen } from "@earendil-works/pi-tui";

// Pi has no extension hook for the built-in tree or transcript. Keep access to
// the private interactive renderer here and opt out on untested versions.
const SUPPORTED = new Set(["1.7.0", "1.8.0"]);
const KEY = "ctrl+g";
type Message = Extract<SessionEntry, { type: "message" }>["message"];
type Anchor = { message: Message; messageId?: string };
type Host = {
	renderer: TuiAltScreen;
	sessionManager: SessionManager;
	documentContainer: Container;
	chatContainer: Container;
	transcriptScrollView: ScrollView;
	showTreeSelector(initialSelectedId?: string): void;
	addMessageToChat(message: Message, options?: { messageId?: string }): void;
};

function findRow(host: Host, entry: SessionEntry, anchors: WeakMap<Component, Anchor>): number | undefined {
	const entries = host.sessionManager.buildContextEntries();
	if (!entries.some(({ id }) => id === entry.id)) return;

	const chat = host.chatContainer;
	const children = chat.children;
	const width = host.transcriptScrollView.getContentWidth(host.renderer.terminal.columns);
	const tool = (callId: string) => {
		const matches = children.filter((child) => child instanceof ToolExecutionComponent &&
			(child as unknown as { toolCallId: string }).toolCallId === callId);
		return matches.length === 1 ? matches[0] : undefined;
	};
	const message = entry.type === "message" ? entry.message : undefined;
	// Pi may rebuild the transcript before binding extensions (e.g. /reload).
	// In that case the native components already carry their persisted IDs.
	let target = children.find((child) => anchors.get(child)?.messageId === entry.id ||
		(child as Component & { messageId?: string }).messageId === entry.id);
	if (!target && message) {
		// Live user messages have no entry ID at render time. The stored message is
		// the very same object. The streaming assistant component retains it too.
		target = children.find((child) => anchors.get(child)?.message === message ||
			(child instanceof AssistantMessageComponent && (child as unknown as { lastMessage: Message }).lastMessage === message));
		if (message.role === "toolResult") target = tool(message.toolCallId);
		if (message.role === "bashExecution" && !target) {
			// Shell results never pass through addMessageToChat during a live run.
			// Match occurrences in render order only when the counts agree.
			const runs = entries.filter((item) => item.type === "message" && item.message.role === "bashExecution" &&
				item.message.command === message.command);
			const rows = children.filter((child) => child instanceof BashExecutionComponent && child.getCommand() === message.command);
			if (runs.length === rows.length) target = rows[runs.findIndex(({ id }) => id === entry.id)];
		}
	}
	if (!target && entry.type === "custom_message" && entry.display) {
		// Live custom messages can get a different timestamp when persisted.
		// Match their shared content and occurrence, not rendered text.
		const matches = (item: { customType: string; content: unknown }) =>
			item.customType === entry.customType && item.content === entry.content;
		const messages = entries.filter((item) => item.type === "custom_message" && item.display && matches(item));
		const rows = children.filter((child) => {
			const msg = anchors.get(child)?.message;
			return msg?.role === "custom" && matches(msg);
		});
		if (rows.length === messages.length) target = rows[messages.findIndex(({ id }) => id === entry.id)];
	}
	if (!target && entry.type === "compaction" && entries[0]?.id === entry.id) {
		target = children.find((child) => anchors.get(child)?.message.role === "compactionSummary");
	}

	const firstVisible = (component: Component | undefined) => component?.render(width)
		.findIndex((line) => stripVTControlCharacters(line).trim().length > 0) ?? -1;
	let first = firstVisible(target);
	if (first < 0 && message?.role === "assistant") {
		// Pure tool calls may render no assistant text; jump to the first visible tool card.
		for (const block of message.content) {
			if (block.type !== "toolCall") continue;
			target = tool(block.id);
			first = firstVisible(target);
			if (first >= 0) break;
		}
	}
	if (!target || first < 0) return;

	// Use the same width as the ScrollView, including the scrollbar gutter.
	// The document is the concatenation of the header, resources, and chat.
	let row = first;
	for (const section of host.documentContainer.children) {
		if (section === chat) break;
		row += section.render(width).length;
	}
	for (const child of children) {
		if (child === target) return row;
		row += child.render(width).length;
	}
}

function install(): (() => void) | undefined {
	const proto = InteractiveMode.prototype as unknown as Host;
	const { showTreeSelector, addMessageToChat } = proto;
	if (typeof showTreeSelector !== "function" || typeof addMessageToChat !== "function") return;
	const anchors = new WeakMap<Component, Anchor>();
	let active = true;

	function addMessage(this: Host, message: Message, options?: { messageId?: string }) {
		const children = this.chatContainer.children;
		const count = children.length;
		addMessageToChat.call(this, message, options);
		for (let i = count; i < children.length; i++) {
			const child = children[i]!;
			if (!(child instanceof Spacer)) anchors.set(child, { message, messageId: options?.messageId });
		}
	}

	function showTree(this: Host, initialSelectedId?: string) {
		const renderer = this.renderer;
		const previous = renderer.getFocusedComponent();
		showTreeSelector.call(this, initialSelectedId);
		const focused = renderer.getFocusedComponent();
		if (!active || !(renderer instanceof TuiAltScreen) || focused === previous || !(focused instanceof TreeSelectorComponent) ||
			!(this.transcriptScrollView instanceof ScrollView)) return;

		const tree = focused;
		const list = tree.getTreeList();
		if (typeof list.onCancel !== "function") return;
		const searchLine = (tree as unknown as { searchLine: Component }).searchLine;
		const searchIndex = tree.children.indexOf(searchLine);
		if (searchIndex < 0) return;
		tree.children.splice(searchIndex, 0, {
			invalidate() {},
			render: (width) => [truncateToWidth(`  ${rawKeyHint(KEY, "jump")}`, width)],
		});

		const handleInput = tree.handleInput.bind(tree);
		tree.handleInput = (data) => {
			// Label editing and all other keys (notably Enter) stay with the native tree.
			if (!active || !tree.capturesViewportInput || !matchesKey(data, KEY)) return handleInput(data);
			const entry = list.getSelectedNode()?.entry;
			const row = entry && findRow(this, entry, anchors);
			if (row === undefined) {
				renderer.flash(entry ? "Jump: entry is not in the visible transcript" : "Jump: no entry selected");
				return;
			}
			// Call the native close callback directly: Escape may just clear the
			// search, and Enter can navigate the tree and abort the current run.
			list.onCancel?.();
			// Closing the selector changes the viewport height. Lay out the editor
			// first, so the scroll position is clamped against the new height.
			renderer.renderNow();
			this.transcriptScrollView.scrollTo(row, { disableFollow: true });
		};
	}

	proto.addMessageToChat = addMessage;
	proto.showTreeSelector = showTree;
	return () => {
		active = false;
		if (proto.addMessageToChat === addMessage) proto.addMessageToChat = addMessageToChat;
		if (proto.showTreeSelector === showTree) proto.showTreeSelector = showTreeSelector;
	};
}

export default function (pi: ExtensionAPI) {
	if (!SUPPORTED.has(VERSION)) return;
	let uninstall: (() => void) | undefined;
	pi.on("session_start", (_event, ctx) => {
		if (ctx.mode === "tui") uninstall ??= install();
	});
	pi.on("session_shutdown", () => {
		uninstall?.();
		uninstall = undefined;
	});
}
