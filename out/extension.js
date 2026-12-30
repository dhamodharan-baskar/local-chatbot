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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const chatService_1 = require("./chat/chatService");
const chatCommands_1 = require("./commands/chatCommands");
const editCommands_1 = require("./commands/editCommands");
const settings_1 = require("./config/settings");
const editorContextCollector_1 = require("./editor/editorContextCollector");
const workspaceEditor_1 = require("./editor/workspaceEditor");
const workspaceFiles_1 = require("./editor/workspaceFiles");
const ollamaClient_1 = require("./llm/ollamaClient");
const chatViewProvider_1 = require("./webview/chatViewProvider");
/** Composition root: the only place that creates objects and connects them. */
function activate(context) {
    const workspaceFiles = new workspaceFiles_1.WorkspaceFiles();
    const chatService = new chatService_1.ChatService({
        readSettings: settings_1.readSettings,
        collectContext: editorContextCollector_1.collectEditorContext,
        readMentionedFiles: prompt => workspaceFiles.readMentioned(prompt),
        createModel: (settings, needsVision) => new ollamaClient_1.OllamaClient(settings.ollamaUrl, needsVision ? settings.visionModel : settings.model, settings.contextTokens)
    });
    const chatView = new chatViewProvider_1.ChatViewProvider(context.extensionUri, chatService, workspaceFiles, new workspaceEditor_1.WorkspaceEditor());
    context.subscriptions.push(vscode.window.registerWebviewViewProvider(chatViewProvider_1.ChatViewProvider.viewId, chatView), ...(0, chatCommands_1.registerChatCommands)(chatView), ...(0, editCommands_1.registerEditCommands)());
}
function deactivate() { }
//# sourceMappingURL=extension.js.map