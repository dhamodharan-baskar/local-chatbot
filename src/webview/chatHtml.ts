import * as vscode from "vscode";

export function mediaRoot(extensionUri: vscode.Uri): vscode.Uri {
  return vscode.Uri.joinPath(extensionUri, "media");
}

export function renderChatHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  const assetUri = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot(extensionUri), file));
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
