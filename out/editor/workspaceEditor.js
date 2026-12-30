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
exports.WorkspaceEditor = void 0;
const vscode = __importStar(require("vscode"));
const fileEdits_1 = require("../chat/fileEdits");
/** Changes workspace files, always behind the user's permission. */
class WorkspaceEditor {
    /** Kept in memory only, so the choice ends with the VS Code session. */
    chosenMode;
    get replyMode() {
        return this.chosenMode;
    }
    /** Asks once per session. */
    async ensureReplyMode() {
        return this.chosenMode ?? this.askReplyMode();
    }
    /** Always asks. Dismissing the question keeps the earlier choice, or means text for this one time. */
    async askReplyMode() {
        const answer = await vscode.window.showInformationMessage("Should Qwen edit your code or only answer in the chat?", { modal: true, detail: "Your choice is kept until you close VS Code. You can change it at the top of the chat." }, "Edit code", "Answer in text");
        if (answer)
            this.chosenMode = answer === "Edit code" ? "edit" : "text";
        return this.chosenMode ?? "text";
    }
    /** Applies all edits or, if any of them does not fit, none. Returns the paths that changed. */
    async applyEdits(edits) {
        if (this.chosenMode !== "edit")
            throw new Error("editing is not allowed");
        const changes = new Map();
        for (const edit of edits) {
            const uri = resolveInWorkspace(edit.path);
            const key = uri.toString();
            let change = changes.get(key);
            if (!change) {
                const document = (await exists(uri)) ? await vscode.workspace.openTextDocument(uri) : undefined;
                if (!document && !(0, fileEdits_1.isNewFile)(edit))
                    throw new Error(`${edit.path} does not exist`);
                change = { uri, path: edit.path, text: document?.getText() ?? "", document };
                changes.set(key, change);
            }
            if (!(0, fileEdits_1.isNewFile)(edit))
                change.text = (0, fileEdits_1.applyFileEdit)(change.text, edit);
            else if (change.text.trim() === "")
                change.text = edit.replace.join("\n") + "\n";
            else
                throw new Error(`${edit.path} already exists`);
        }
        // Files with unsaved work stay unsaved: saving them is the user's decision.
        const unsaved = new Set([...changes.values()].filter(change => change.document?.isDirty));
        const workspaceEdit = new vscode.WorkspaceEdit();
        for (const { uri, text, document } of changes.values()) {
            if (document)
                workspaceEdit.replace(uri, new vscode.Range(0, 0, document.lineCount, 0), text);
            else
                workspaceEdit.createFile(uri, { contents: new TextEncoder().encode(text) });
        }
        if (!(await vscode.workspace.applyEdit(workspaceEdit)))
            throw new Error("VS Code rejected the change");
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
    async deleteFile(uri) {
        if ((await this.ensureReplyMode()) !== "edit")
            return;
        const answer = await vscode.window.showInformationMessage(`Are you sure you want to delete the file: ${uri.fsPath}?`, { modal: true }, "Delete");
        if (answer === "Delete")
            await vscode.workspace.fs.delete(uri);
    }
}
exports.WorkspaceEditor = WorkspaceEditor;
/** The path comes from the model, so it must not lead outside the workspace or into Git's own files. */
function resolveInWorkspace(path) {
    const folders = vscode.workspace.workspaceFolders ?? [];
    if (folders.length === 0)
        throw new Error("open a folder first, only files in a workspace can be edited");
    const segments = path.split(/[\\/]/).filter(segment => segment !== ".");
    const isAbsolute = segments[0] === "" || /^[a-z]:$/i.test(segments[0]);
    if (isAbsolute || segments.includes("..") || segments.some(segment => segment.toLowerCase() === ".git")) {
        throw new Error(`${path} is not a file Qwen may edit`);
    }
    // With several folders open, the paths shown to the model start with the folder name.
    if (folders.length === 1)
        return vscode.Uri.joinPath(folders[0].uri, ...segments);
    const folder = folders.find(({ name }) => name === segments[0]);
    if (!folder)
        throw new Error(`${path} does not start with a workspace folder name`);
    return vscode.Uri.joinPath(folder.uri, ...segments.slice(1));
}
async function exists(uri) {
    try {
        await vscode.workspace.fs.stat(uri);
        return true;
    }
    catch (error) {
        if (error instanceof vscode.FileSystemError && error.code === "FileNotFound")
            return false;
        throw error;
    }
}
//# sourceMappingURL=workspaceEditor.js.map