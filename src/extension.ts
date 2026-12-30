import * as vscode from "vscode";
import { ChatService } from "./chat/chatService";
import { registerChatCommands } from "./commands/chatCommands";
import { registerEditCommands } from "./commands/editCommands";
import { readSettings } from "./config/settings";
import { collectEditorContext } from "./editor/editorContextCollector";
import { WorkspaceEditor } from "./editor/workspaceEditor";
import { WorkspaceFiles } from "./editor/workspaceFiles";
import { OllamaClient } from "./llm/ollamaClient";
import { ChatViewProvider } from "./webview/chatViewProvider";

/** Composition root: the only place that creates objects and connects them. */
export function activate(context: vscode.ExtensionContext): void {
  const workspaceFiles = new WorkspaceFiles();
  const chatService = new ChatService({
    readSettings,
    collectContext: collectEditorContext,
    readMentionedFiles: prompt => workspaceFiles.readMentioned(prompt),
    createModel: (settings, needsVision) =>
      new OllamaClient(settings.ollamaUrl, needsVision ? settings.visionModel : settings.model, settings.contextTokens)
  });
  const chatView = new ChatViewProvider(context.extensionUri, chatService, workspaceFiles, new WorkspaceEditor());

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(ChatViewProvider.viewId, chatView),
    ...registerChatCommands(chatView),
    ...registerEditCommands()
  );
}

export function deactivate(): void {}
