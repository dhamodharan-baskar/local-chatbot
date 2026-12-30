"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseWebviewRequest = parseWebviewRequest;
/** Webview messages arrive untyped, so check them before use. */
function parseWebviewRequest(message) {
    if (typeof message !== "object" || message === null)
        return undefined;
    const { type, prompt, mode, name, query } = message;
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
//# sourceMappingURL=messages.js.map