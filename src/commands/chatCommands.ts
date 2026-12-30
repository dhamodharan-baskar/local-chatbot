import * as vscode from "vscode";
import { buildExplainPrompt } from "../chat/promptBuilder";
import { ChatViewProvider } from "../webview/chatViewProvider";

export function registerChatCommands(chatView: ChatViewProvider): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand("localQwen.openChat", () => chatView.open()),
    vscode.commands.registerCommand("localQwen.attachFiles", () => chatView.attach(false)),
    vscode.commands.registerCommand("localQwen.readMarkdownInstructions", () => chatView.attach(true)),
    vscode.commands.registerCommand("localQwen.explainSelection", () => explainSelection(chatView))
  ];
}

async function explainSelection(chatView: ChatViewProvider): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.selection.isEmpty) {
    void vscode.window.showInformationMessage("Select code first.");
    return;
  }
  const { document, selection } = editor;
  await chatView.open(buildExplainPrompt(document.languageId, document.getText(selection)));
}
