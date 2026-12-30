/** File content that is ready to be placed in a prompt. */
export type Attachment =
  | { kind: "text"; name: string; languageId: string; text: string }
  | { kind: "image"; name: string; base64: string };

/** A file the user attached. It is read for every question, so the model sees the latest version. */
export interface AttachmentSource {
  name: string;
  /** Instructions tell the model how to behave; other attachments are reference material. */
  asInstructions: boolean;
  read(): Promise<Attachment>;
}
