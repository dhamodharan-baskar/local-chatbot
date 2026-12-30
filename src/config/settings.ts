import * as vscode from "vscode";

export interface AssistantSettings {
  ollamaUrl: string;
  model: string;
  visionModel: string;
  contextTokens: number;
  includeActiveFile: boolean;
  includeOpenFiles: boolean;
  maxContextCharacters: number;
  maxOpenFiles: number;
}

/** Reads current values on every call, so settings changes apply without a reload. */
export function readSettings(): AssistantSettings {
  const config = vscode.workspace.getConfiguration("localQwen");
  return {
    ollamaUrl: config.get("ollamaUrl", "http://127.0.0.1:11434"),
    model: config.get("model", "qwen2.5-coder:14b"),
    visionModel: config.get("visionModel", "qwen2.5vl:7b"),
    contextTokens: config.get("contextTokens", 16384),
    includeActiveFile: config.get("includeActiveFile", true),
    includeOpenFiles: config.get("includeOpenFiles", true),
    maxContextCharacters: config.get("maxContextCharacters", 30000),
    maxOpenFiles: config.get("maxOpenFiles", 10)
  };
}
