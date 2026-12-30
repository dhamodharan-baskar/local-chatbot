import * as vscode from "vscode";
import { EditorContext, FileSnapshot } from "../chat/chatContext";
import { AssistantSettings } from "../config/settings";

export async function collectEditorContext(settings: AssistantSettings): Promise<EditorContext> {
  return {
    activeFile: settings.includeActiveFile ? snapshotActiveFile() : undefined,
    openFiles: settings.includeOpenFiles ? await snapshotOtherOpenFiles(settings.maxOpenFiles) : []
  };
}

function snapshotActiveFile(): EditorContext["activeFile"] {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return undefined;

  const { document, selection } = editor;
  return {
    ...snapshot(document),
    selection: selection.isEmpty
      ? undefined
      : { startLine: selection.start.line + 1, text: document.getText(selection) }
  };
}

async function snapshotOtherOpenFiles(maxFiles: number): Promise<FileSnapshot[]> {
  const documents = await collectOpenTextDocuments();
  const activeUri = vscode.window.activeTextEditor?.document.uri.toString();
  return documents
    .filter(document => document.uri.toString() !== activeUri)
    .slice(0, maxFiles)
    .map(snapshot);
}

function snapshot(document: vscode.TextDocument): FileSnapshot {
  return {
    path: vscode.workspace.asRelativePath(document.uri),
    languageId: document.languageId,
    text: document.getText()
  };
}

async function collectOpenTextDocuments(): Promise<vscode.TextDocument[]> {
  const uris = new Set<string>();

  for (const group of vscode.window.tabGroups.all) {
    for (const tab of group.tabs) {
      if (tab.input instanceof vscode.TabInputText) uris.add(tab.input.uri.toString());
    }
  }
  for (const document of vscode.workspace.textDocuments) {
    if (document.uri.scheme === "file" || document.uri.scheme === "untitled") uris.add(document.uri.toString());
  }

  const documents: vscode.TextDocument[] = [];
  for (const uri of uris) {
    try {
      documents.push(await vscode.workspace.openTextDocument(vscode.Uri.parse(uri)));
    } catch {
      // Skip tabs that can no longer be opened.
    }
  }
  return documents;
}
