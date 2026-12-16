// cmux-tui-journal-plugin
import { execFile, spawn } from "node:child_process";
import { isSubagentSession } from "./shared/subagent-guard";

const helper = process.env.CMUX_TUI_HOOK;

function emit(nativeEvent: string, event: unknown, context: any): void {
  // Subagent runs are intermediate: their lifecycle events would land on the
  // parent terminal (shared CMUX_* env) and trigger "Pi finished" notices and
  // premature done-checkmarks. Journal only the root session.
  if (isSubagentSession(context)) return;
  if (!process.env.CMUX_TUI_SOCKET || !process.env.CMUX_TUI_TERMINAL_ID || !helper) return;
  const promptState = nativeEvent === "ui_prompt_start" ? "blocked" : nativeEvent === "ui_prompt_end" ? "working" : undefined;
  let payload: string;
  try {
    payload = JSON.stringify({
      event,
      context: {
        session_id: context?.sessionManager?.getSessionId?.(),
        cwd: context?.cwd,
      },
    });
  } catch (_) {
    return;
  }
  if (promptState) {
    const args = [
      "agent", "report",
      "--terminal", process.env.CMUX_TUI_TERMINAL_ID,
      "--state", promptState,
      "--source", "hook",
    ];
    const sessionId = context?.sessionManager?.getSessionId?.();
    if (typeof sessionId === "string" && sessionId) args.push("--source-session", sessionId);
    execFile("cmux", args, { env: process.env, timeout: 3000 }, () => {});
    return;
  }
  const child = spawn(helper, ["pi", nativeEvent], {
    env: process.env,
    stdio: ["pipe", "ignore", "ignore"],
  });
  child.on("error", () => {});
  child.stdin.on("error", () => {});
  child.stdin.end(payload);
}

export default function cmuxTuiJournal(pi: any) {
  for (const eventName of [
    "session_start",
    "session_info_changed",
    "session_before_switch",
    "session_before_fork",
    "session_before_tree",
    "session_tree",
    "before_agent_start",
    "agent_start",
    "turn_start",
    "turn_end",
    "message_start",
    "message_end",
    "tool_execution_start",
    "tool_execution_end",
    "tool_call",
    "tool_result",
    "ui_prompt_start",
    "ui_prompt_end",
    "session_before_compact",
    "session_compact",
    "agent_end",
    "agent_settled",
    "model_select",
    "thinking_level_select",
    "user_bash",
    "session_shutdown",
  ]) {
    pi.on(eventName, (event: unknown, context: any) => {
      emit(eventName, event, context);
    });
  }
}
