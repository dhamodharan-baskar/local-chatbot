"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.mediaRoot = mediaRoot;
exports.renderChatHtml = renderChatHtml;
const vscode = __importStar(require("vscode"));
function mediaRoot(extensionUri) {
    return vscode.Uri.joinPath(extensionUri, "media");
}
function renderChatHtml(webview, extensionUri) {
    const assetUri = (file) => webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot(extensionUri), file));
    return `<!DOCTYPE html>
<html lang="en">
  <head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src ${webview.cspSource};">
  <link rel="stylesheet" href="${assetUri("chat.css")}">
</head>
<body>
  <div id="app">
    <div class="header">
      <div id="status" role="status">Local Qwen · Ollama</div>
      <button type="button" id="reply-mode" class="secondary badge" title="Change whether Qwen may edit files" hidden></button>
      <button type="button" id="plan-badge" class="secondary badge" aria-label="Exit plan mode" title="Exit plan mode" hidden>Plan mode ×</button>
    </div>
    <div id="messages" role="log" aria-live="polite"></div>
    <form id="form">
      <div id="attachments" aria-label="Attached files"></div>
      <div class="composer">
        <div id="menu" role="listbox" aria-label="Suggestions" hidden></div>
        <textarea id="prompt" placeholder="Ask about your code. @ to mention a file, / for commands" aria-label="Chat input" aria-controls="menu" title="Enter to send, Shift+Enter for a new line"></textarea>
      </div>
      <div class="actions">
        <button type="button" id="attach" class="secondary">Attach files</button>
        <button id="send" aria-label="Send message">Send</button>
      </div>
    </form>
  </div>
  <script src="${assetUri("loader.js")}"></script>
  <script src="${assetUri("menu.js")}"></script>
  <script src="${assetUri("chat.js")}"></script>
</body>
</html>`;
}
//# sourceMappingURL=chatHtml.js.map