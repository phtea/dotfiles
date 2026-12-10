import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const REVIEW_KEYWORDS = /(?<![\p{L}\p{N}])(ревью|review|проверь|verify|verification|аудит|audit)(?![\p{L}\p{N}])/iu;
const MR_URL = /(?:\/pulls\/|\/merge_requests\/|\/pull\/|\/merge_request\/)(\d+)/;
const MR_HASH = /#(\d+)/;
const MR_MENTION = /\bMR\s*#?(\d+)\b/i;
const FULL_JIRA = /\b[A-Z]{2,}-(\d+)\b/g;
const SHORT_JIRA = /\b(\d{4,})\b/g;

type TaskInfo = {
	keys: string[];
	mrNumber?: string;
	isReview: boolean;
};

function extractTaskInfo(text: string): TaskInfo {
	// First pass: find MR references so their numbers are not mistaken for Jira keys.
	const mrUrlMatch = text.match(MR_URL);
	const mrHashMatch = text.match(MR_HASH);
	const mrMentionMatch = text.match(MR_MENTION);
	const mrNumber = mrUrlMatch?.[1] ?? mrHashMatch?.[1] ?? mrMentionMatch?.[1];

	// Remove MR references before looking for short numeric keys.
	let cleaned = text;
	if (mrUrlMatch) cleaned = cleaned.replace(mrUrlMatch[0], " ");
	if (mrHashMatch) cleaned = cleaned.replace(mrHashMatch[0], " ");
	if (mrMentionMatch) cleaned = cleaned.replace(mrMentionMatch[0], " ");

	const keys: string[] = [];
	const seen = new Set<string>();

	for (const match of cleaned.matchAll(FULL_JIRA)) {
		const num = match[1];
		if (!seen.has(num)) {
			keys.push(num);
			seen.add(num);
		}
	}

	for (const match of cleaned.matchAll(SHORT_JIRA)) {
		const num = match[1];
		if (!seen.has(num)) {
			keys.push(num);
			seen.add(num);
		}
	}

	const isReview = REVIEW_KEYWORDS.test(text) || Boolean(mrUrlMatch);

	return { keys, mrNumber, isReview };
}

function formatName(keys: string[], mrNumber: string | undefined, isReview: boolean): string {
	const prefix = isReview ? "R" : "D";
	const joined = keys.join(";");
	if (mrNumber && isReview) {
		return keys.length ? `${prefix}-${joined}(#${mrNumber})` : `${prefix}-(#${mrNumber})`;
	}
	return `${prefix}-${joined}`;
}

export default function (pi: ExtensionAPI) {
	const namedSessions = new Set<string>();

	pi.on("input", async (event, ctx) => {
		if (event.source === "extension") return;

		const sessionId = ctx.sessionManager.getSessionId();
		if (namedSessions.has(sessionId)) return;

		const { keys, mrNumber, isReview } = extractTaskInfo(event.text);

		// Need at least one identifier: Jira keys or MR number.
		if (!keys.length && !mrNumber) return;
		// MR-only naming makes sense only for reviews; dev tasks require keys.
		if (!keys.length && !isReview) return;

		const name = formatName(keys, mrNumber, isReview);
		pi.setSessionName(name);
		namedSessions.add(sessionId);
	});
}