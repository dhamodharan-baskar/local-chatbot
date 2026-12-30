import * as vscode from "vscode";
import { ChatService } from "../chat/chatService";
import { parseFileEdits } from "../chat/fileEdits";
import { pickAttachments } from "../editor/attachmentPicker";
import { WorkspaceEditor } from "../editor/workspaceEditor";
import { WorkspaceFiles } from "../editor/workspaceFiles";
import { ChatMode } from "../chat/chatContext";
import { mediaRoot, renderChatHtml } from "./chatHtml";
import { parseWebviewRequest, WebviewEvent } from "./messages";

/** Connects the chat webview to the ChatService. */
export class ChatViewProvider implements vscode.WebviewViewProvider {
  static readonly viewId = "localQwen.chatView";

  private view?: vscode.WebviewView;
  private pendingPrompt?: string;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly chatService: ChatService,
    private readonly workspaceFiles: WorkspaceFiles,
    private readonly workspaceEditor: WorkspaceEditor
  ) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = { enableScripts: true, localResourceRoots: [mediaRoot(this.extensionUri)] };
    view.webview.onDidReceiveMessage(message => this.handleMessage(message));
    view.onDidDispose(() => {
      if (this.view === view) this.view = undefined;
    });
    view.webview.html = renderChatHtml(view.webview, this.extensionUri);
    this.sendAttachments();
    this.sendReplyMode();
    this.sendPendingPrompt();
  }

  /** Shows the chat, optionally with a prompt filled in for the user to review and send. */
  async open(prompt?: string): Promise<void> {
    if (prompt) this.pendingPrompt = prompt;
    await vscode.commands.executeCommand(`${ChatViewProvider.viewId}.focus`);
    this.sendPendingPrompt();
  }

  async attach(asInstructions: boolean): Promise<void> {
    await this.open();
    for (const source of await pickAttachments(asInstructions)) this.chatService.attach(source);
    this.sendAttachments();
  }

  private async handleMessage(message: unknown): Promise<void> {
    const request = parseWebviewRequest(message);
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

  private async answer(prompt: string, mode: ChatMode): Promise<void> {
    try {
      // A plan never changes files, so there is nothing to ask permission for.
      if (mode === "chat" && (await this.workspaceEditor.ensureReplyMode()) === "edit") mode = "edit";
      this.sendReplyMode();
      const reply = await this.chatService.ask(prompt, mode, token => this.post({ type: "token", token }));
      if (mode === "edit") this.post({ type: "token", token: await this.applyEdits(reply) });
      this.post({ type: "done" });
    } catch (error) {
      this.post({ type: "error", error: error instanceof Error ? error.message : String(error) });
    }
  }

  /** Returns a line for the chat that says what happened to the files. */
  private async applyEdits(reply: string): Promise<string> {
    try {
      const edits = parseFileEdits(reply);
      if (edits.length === 0) return "\n\nNo files were changed.";
      return `\n\n✓ Edited ${(await this.workspaceEditor.applyEdits(edits)).join(", ")}`;
    } catch (error) {
      return `\n\n✗ Edit failed: ${error instanceof Error ? error.message : String(error)}.`;
    }
  }

  private sendReplyMode(): void {
    this.post({ type: "replyMode", mode: this.workspaceEditor.replyMode });
  }

  private sendAttachments(): void {
    const items = this.chatService.attachments.map(({ name, asInstructions }) => ({ name, asInstructions }));
    this.post({ type: "attachments", items });
  }

  /** The view may not exist yet when open() is called, so the prompt waits until it does. */
  private sendPendingPrompt(): void {
    if (!this.pendingPrompt || !this.view) return;
    this.post({ type: "prefill", prompt: this.pendingPrompt });
    this.pendingPrompt = undefined;
  }

  private post(event: WebviewEvent): void {
    void this.view?.webview.postMessage(event);
  }
}
