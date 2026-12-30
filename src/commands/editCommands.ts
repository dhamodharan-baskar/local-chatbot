import * as vscode from "vscode";

export function registerEditCommands(): vscode.Disposable[] {
  return [
    vscode.commands.registerCommand("localQwen.editFile", editActiveFile),
    vscode.commands.registerCommand("localQwen.summarizeChanges", summarizeChanges)
  ];
}

/** Placeholder: appends a fixed line until model-driven editing exists. */
async function editActiveFile(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  const { document } = editor;
  const newText = document.getText() + "\n// This is a new line added by Local Qwen";
  await editor.edit(builder => builder.replace(new vscode.Range(0, 0, document.lineCount, 0), newText));
}

/** Placeholder: reports the document version, not a real summary. */
function summarizeChanges(): void {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;
  void vscode.window.showInformationMessage(`Summary of changes: ${editor.document.version} edits made.`);
}
