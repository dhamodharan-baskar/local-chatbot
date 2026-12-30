import * as vscode from "vscode";
import { applyFileEdit, FileEdit, isNewFile } from "../chat/fileEdits";

/** "edit" lets Qwen change files; "text" only shows the answer in the chat. */
export type ReplyMode = "edit" | "text";

/** Changes workspace files, always behind the user's permission. */
export class WorkspaceEditor {
  /** Kept in memory only, so the choice ends with the VS Code session. */
  private chosenMode?: ReplyMode;

  get replyMode(): ReplyMode | undefined {
    return this.chosenMode;
  }

  /** Asks once per session. */
  async ensureReplyMode(): Promise<ReplyMode> {
    return this.chosenMode ?? this.askReplyMode();
  }

  /** Always asks. Dismissing the question keeps the earlier choice, or means text for this one time. */
  async askReplyMode(): Promise<ReplyMode> {
    const answer = await vscode.window.showInformationMessage(
      "Should Qwen edit your code or only answer in the chat?",
      { modal: true, detail: "Your choice is kept until you close VS Code. You can change it at the top of the chat." },
      "Edit code",
      "Answer in text"
    );
    if (answer) this.chosenMode = answer === "Edit code" ? "edit" : "text";
    return this.chosenMode ?? "text";
  }

  /** Applies all edits or, if any of them does not fit, none. Returns the paths that changed. */
  async applyEdits(edits: FileEdit[]): Promise<string[]> {
    if (this.chosenMode !== "edit") throw new Error("editing is not allowed");

    const changes = new Map<string, { uri: vscode.Uri; path: string; text: string; document?: vscode.TextDocument }>();
    for (const edit of edits) {
      const uri = resolveInWorkspace(edit.path);
      const key = uri.toString();
      let change = changes.get(key);
      if (!change) {
        const document = (await exists(uri)) ? await vscode.workspace.openTextDocument(uri) : undefined;
        if (!document && !isNewFile(edit)) throw new Error(`${edit.path} does not exist`);
        change = { uri, path: edit.path, text: document?.getText() ?? "", document };
        changes.set(key, change);
      }
      if (!isNewFile(edit)) change.text = applyFileEdit(change.text, edit);
      else if (change.text.trim() === "") change.text = edit.replace.join("\n") + "\n";
      else throw new Error(`${edit.path} already exists`);
    }

    // Files with unsaved work stay unsaved: saving them is the user's decision.
    const unsaved = new Set([...changes.values()].filter(change => change.document?.isDirty));
    const workspaceEdit = new vscode.WorkspaceEdit();
    for (const { uri, text, document } of changes.values()) {
      if (document) workspaceEdit.replace(uri, new vscode.Range(0, 0, document.lineCount, 0), text);
      else workspaceEdit.createFile(uri, { contents: new TextEncoder().encode(text) });
    }
    if (!(await vscode.workspace.applyEdit(workspaceEdit))) throw new Error("VS Code rejected the change");

    for (const change of changes.values()) {
      const document = await vscode.workspace.openTextDocument(change.uri);
      if (!unsaved.has(change) && document.isDirty && !(await document.save())) {
        throw new Error(`${change.path} was changed but could not be saved`);
      }
      // Open tabs let the user review the change and undo it.
      await vscode.window.showTextDocument(document, { preview: false, preserveFocus: true });
    }
    return [...changes.values()].map(change => change.path);
  }

  async deleteFile(uri: vscode.Uri): Promise<void> {
    if ((await this.ensureReplyMode()) !== "edit") return;

    const answer = await vscode.window.showInformationMessage(
      `Are you sure you want to delete the file: ${uri.fsPath}?`,
      { modal: true },
      "Delete"
    );
    if (answer === "Delete") await vscode.workspace.fs.delete(uri);
  }
}

/** The path comes from the model, so it must not lead outside the workspace or into Git's own files. */
function resolveInWorkspace(path: string): vscode.Uri {
  const folders = vscode.workspace.workspaceFolders ?? [];
  if (folders.length === 0) throw new Error("open a folder first, only files in a workspace can be edited");

  const segments = path.split(/[\\/]/).filter(segment => segment !== ".");
  const isAbsolute = segments[0] === "" || /^[a-z]:$/i.test(segments[0]);
  if (isAbsolute || segments.includes("..") || segments.some(segment => segment.toLowerCase() === ".git")) {
    throw new Error(`${path} is not a file Qwen may edit`);
  }
  // With several folders open, the paths shown to the model start with the folder name.
  if (folders.length === 1) return vscode.Uri.joinPath(folders[0].uri, ...segments);
  const folder = folders.find(({ name }) => name === segments[0]);
  if (!folder) throw new Error(`${path} does not start with a workspace folder name`);
  return vscode.Uri.joinPath(folder.uri, ...segments.slice(1));
}

async function exists(uri: vscode.Uri): Promise<boolean> {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch (error) {
    if (error instanceof vscode.FileSystemError && error.code === "FileNotFound") return false;
    throw error;
  }
}
