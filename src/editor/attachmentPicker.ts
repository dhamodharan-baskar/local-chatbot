import * as vscode from "vscode";
import { AttachmentSource } from "../chat/attachments";
import { readAttachment } from "./attachmentReader";

/** Lets the user choose files. Unreadable ones are reported now rather than when a question is asked. */
export async function pickAttachments(asInstructions: boolean): Promise<AttachmentSource[]> {
  const uris = await vscode.window.showOpenDialog({
    canSelectMany: true,
    filters: asInstructions ? { Markdown: ["md", "markdown"] } : undefined,
    title: asInstructions ? "Select Markdown Instructions" : "Attach Files"
  });

  const sources: AttachmentSource[] = [];
  for (const uri of uris ?? []) {
    try {
      const { name } = await readAttachment(uri);
      sources.push({ name, asInstructions, read: () => readAttachment(uri) });
    } catch (error) {
      void vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
    }
  }
  return sources;
}
