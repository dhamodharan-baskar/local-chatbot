import { ChatMode } from "../chat/chatContext";
import type { ReplyMode } from "../editor/workspaceEditor";

/** Messages exchanged with media/chat.js. Keep both sides in sync. */
export type WebviewRequest =
  | { type: "ask"; prompt: string; mode: ChatMode }
  | { type: "attachFiles" }
  | { type: "attachInstructions" }
  | { type: "changeReplyMode" }
  | { type: "removeAttachment"; name: string }
  | { type: "searchFiles"; query: string };

export type WebviewEvent =
  | { type: "prefill"; prompt: string }
  | { type: "attachments"; items: { name: string; asInstructions: boolean }[] }
  | { type: "fileSuggestions"; query: string; paths: string[] }
  | { type: "replyMode"; mode?: ReplyMode }
  | { type: "token"; token: string }
  | { type: "done" }
  | { type: "error"; error: string };

/** Webview messages arrive untyped, so check them before use. */
export function parseWebviewRequest(message: unknown): WebviewRequest | undefined {
  if (typeof message !== "object" || message === null) return undefined;
  const { type, prompt, mode, name, query } = message as Record<string, unknown>;
  switch (type) {
    case "attachFiles":
    case "attachInstructions":
    case "changeReplyMode":
      return { type };
    case "ask":
      return typeof prompt === "string" ? { type, prompt, mode: mode === "plan" ? "plan" : "chat" } : undefined;
    case "removeAttachment":
      return typeof name === "string" ? { type, name } : undefined;
    case "searchFiles":
      return typeof query === "string" ? { type, query } : undefined;
    default:
      return undefined;
  }
}
