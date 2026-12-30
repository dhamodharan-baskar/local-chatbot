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
exports.ChatViewProvider = void 0;
const vscode = __importStar(require("vscode"));
const fileEdits_1 = require("../chat/fileEdits");
const attachmentPicker_1 = require("../editor/attachmentPicker");
const chatHtml_1 = require("./chatHtml");
const messages_1 = require("./messages");
/** Connects the chat webview to the ChatService. */
class ChatViewProvider {
    extensionUri;
    chatService;
    workspaceFiles;
    workspaceEditor;
    static viewId = "localQwen.chatView";
    view;
    pendingPrompt;
    constructor(extensionUri, chatService, workspaceFiles, workspaceEditor) {
        this.extensionUri = extensionUri;
        this.chatService = chatService;
        this.workspaceFiles = workspaceFiles;
        this.workspaceEditor = workspaceEditor;
    }
    resolveWebviewView(view) {
        this.view = view;
        view.webview.options = { enableScripts: true, localResourceRoots: [(0, chatHtml_1.mediaRoot)(this.extensionUri)] };
        view.webview.onDidReceiveMessage(message => this.handleMessage(message));
        view.onDidDispose(() => {
            if (this.view === view)
                this.view = undefined;
        });
        view.webview.html = (0, chatHtml_1.renderChatHtml)(view.webview, this.extensionUri);
        this.sendAttachments();
        this.sendReplyMode();
        this.sendPendingPrompt();
    }
    /** Shows the chat, optionally with a prompt filled in for the user to review and send. */
    async open(prompt) {
        if (prompt)
            this.pendingPrompt = prompt;
        await vscode.commands.executeCommand(`${ChatViewProvider.viewId}.focus`);
        this.sendPendingPrompt();
    }
    async attach(asInstructions) {
        await this.open();
        for (const source of await (0, attachmentPicker_1.pickAttachments)(asInstructions))
            this.chatService.attach(source);
        this.sendAttachments();
    }
    async handleMessage(message) {
        const request = (0, messages_1.parseWebviewRequest)(message);
        switch (request?.type) {
            case "ask":
                return this.answer(request.prompt, request.mode);
            case "attachFiles":
                return this.attach(false);
            case "attachInstructions":
                return this.attach(true);
            case "changeReplyMode":
                await this.workspaceEditor.askReplyMode();
                return this.sendReplyMode();
            case "removeAttachment":
                this.chatService.detach(request.name);
                return this.sendAttachments();
            case "searchFiles": {
                const paths = await this.workspaceFiles.suggest(request.query);
                return this.post({ type: "fileSuggestions", query: request.query, paths });
            }
        }
    }
    async answer(prompt, mode) {
        try {
            // A plan never changes files, so there is nothing to ask permission for.
            if (mode === "chat" && (await this.workspaceEditor.ensureReplyMode()) === "edit")
                mode = "edit";
            this.sendReplyMode();
            const reply = await this.chatService.ask(prompt, mode, token => this.post({ type: "token", token }));
            if (mode === "edit")
                this.post({ type: "token", token: await this.applyEdits(reply) });
            this.post({ type: "done" });
        }
        catch (error) {
            this.post({ type: "error", error: error instanceof Error ? error.message : String(error) });
        }
    }
    /** Returns a line for the chat that says what happened to the files. */
    async applyEdits(reply) {
        try {
            const edits = (0, fileEdits_1.parseFileEdits)(reply);
            if (edits.length === 0)
                return "\n\nNo files were changed.";
            return `\n\n✓ Edited ${(await this.workspaceEditor.applyEdits(edits)).join(", ")}`;
        }
        catch (error) {
            return `\n\n✗ Edit failed: ${error instanceof Error ? error.message : String(error)}.`;
        }
    }
    sendReplyMode() {
        this.post({ type: "replyMode", mode: this.workspaceEditor.replyMode });
    }
    sendAttachments() {
        const items = this.chatService.attachments.map(({ name, asInstructions }) => ({ name, asInstructions }));
        this.post({ type: "attachments", items });
    }
    /** The view may not exist yet when open() is called, so the prompt waits until it does. */
    sendPendingPrompt() {
        if (!this.pendingPrompt || !this.view)
            return;
        this.post({ type: "prefill", prompt: this.pendingPrompt });
        this.pendingPrompt = undefined;
    }
    post(event) {
        void this.view?.webview.postMessage(event);
    }
}
exports.ChatViewProvider = ChatViewProvider;
//# sourceMappingURL=chatViewProvider.js.map