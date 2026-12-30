/** Plain data describing what the user is working on. Free of VS Code types so prompts stay testable. */
export interface FileSnapshot {
  path: string;
  languageId: string;
  text: string;
}

export interface SelectionSnapshot {
  startLine: number;
  text: string;
}

export interface EditorContext {
  activeFile?: FileSnapshot & { selection?: SelectionSnapshot };
  openFiles: FileSnapshot[];
}

/** "plan" asks for an approach instead of code; "edit" asks for changes that can be applied to files. */
export type ChatMode = "chat" | "plan" | "edit";
