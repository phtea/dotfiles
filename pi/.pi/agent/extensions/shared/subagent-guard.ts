/**
 * Shared detection of pi-subagent sessions.
 *
 * pi-subagents (the Agent tool) runs each subagent as a full pi session that
 * inherits every extension in this directory. Notification and journal
 * extensions use this guard to stay quiet for intermediate runs: only the
 * root (user-facing) session should notify.
 *
 * Signals (any match → subagent):
 * 1. `parentSession` in the session header — pi-subagents passes it to
 *    SessionManager.create() for every persisted child session; it is a
 *    pi-native SessionHeader field. Primary and rename-proof signal.
 * 2. Session name ending in `#<agentId8>` — pi-subagents names children
 *    `<type>#<agentId.slice(0, 8)>` (agentId is a UUID prefix, hex). Covers
 *    in-memory (nested) children that have no header. May be overwritten by
 *    session-task-name when the child prompt carries a Jira/MR key.
 *
 * Known edge: resuming a child session as the root keeps its header, so it
 * stays "quiet" — acceptable, it is still a former subagent conversation.
 */

type SessionLike = {
	getHeader?: () => { parentSession?: string } | null;
	getSessionName?: () => string | undefined;
};

type CtxLike = { sessionManager?: SessionLike };

const SUBAGENT_NAME_SUFFIX = /#[0-9a-f]{8}$/i;

export function isSubagentSession(ctx: CtxLike | undefined | null): boolean {
	try {
		const sm = ctx?.sessionManager;
		if (!sm) return false;
		if (sm.getHeader?.()?.parentSession) return true;
		const name = sm.getSessionName?.();
		return Boolean(name && SUBAGENT_NAME_SUFFIX.test(name));
	} catch {
		return false;
	}
}