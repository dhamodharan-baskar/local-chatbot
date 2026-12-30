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
exports.collectEditorContext = collectEditorContext;
const vscode = __importStar(require("vscode"));
async function collectEditorContext(settings) {
    return {
        activeFile: settings.includeActiveFile ? snapshotActiveFile() : undefined,
        openFiles: settings.includeOpenFiles ? await snapshotOtherOpenFiles(settings.maxOpenFiles) : []
    };
}
function snapshotActiveFile() {
    const editor = vscode.window.activeTextEditor;
    if (!editor)
        return undefined;
    const { document, selection } = editor;
    return {
        ...snapshot(document),
        selection: selection.isEmpty
            ? undefined
            : { startLine: selection.start.line + 1, text: document.getText(selection) }
    };
}
async function snapshotOtherOpenFiles(maxFiles) {
    const documents = await collectOpenTextDocuments();
    const activeUri = vscode.window.activeTextEditor?.document.uri.toString();
    return documents
        .filter(document => document.uri.toString() !== activeUri)
        .slice(0, maxFiles)
        .map(snapshot);
}
function snapshot(document) {
    return {
        path: vscode.workspace.asRelativePath(document.uri),
        languageId: document.languageId,
        text: document.getText()
    };
}
async function collectOpenTextDocuments() {
    const uris = new Set();
    for (const group of vscode.window.tabGroups.all) {
        for (const tab of group.tabs) {
            if (tab.input instanceof vscode.TabInputText)
                uris.add(tab.input.uri.toString());
        }
    }
    for (const document of vscode.workspace.textDocuments) {
        if (document.uri.scheme === "file" || document.uri.scheme === "untitled")
            uris.add(document.uri.toString());
    }
    const documents = [];
    for (const uri of uris) {
        try {
            documents.push(await vscode.workspace.openTextDocument(vscode.Uri.parse(uri)));
        }
        catch {
            // Skip tabs that can no longer be opened.
        }
    }
    return documents;
}
//# sourceMappingURL=editorContextCollector.js.map