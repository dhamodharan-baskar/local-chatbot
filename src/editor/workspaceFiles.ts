import * as vscode from "vscode";
import { Attachment } from "../chat/attachments";
import { findMentionedPaths, rankPaths } from "../chat/mentions";
import { readAttachment } from "./attachmentReader";

const EXCLUDED = "**/{node_modules,.git,out,dist,build,coverage}/**";
const MAX_FILES = 10000;
const MAX_SUGGESTIONS = 20;
const CACHE_MS = 5000;

/** Resolves @mentions. Only files inside the workspace can be mentioned. */
export class WorkspaceFiles {
  private cache?: { loadedAt: number; files: Promise<Map<string, vscode.Uri>> };

  async suggest(query: string): Promise<string[]> {
    return rankPaths(query, [...(await this.list()).keys()], MAX_SUGGESTIONS);
  }

  async readMentioned(prompt: string): Promise<Attachment[]> {
    if (!prompt.includes("@")) return [];
    const files = await this.list();
    const paths = findMentionedPaths(prompt, [...files.keys()]);
    return Promise.all(paths.map(path => readAttachment(files.get(path)!)));
  }

  /** Cached briefly, because suggestions are requested on every keystroke. */
  private list(): Promise<Map<string, vscode.Uri>> {
    if (!this.cache || Date.now() - this.cache.loadedAt > CACHE_MS) {
      this.cache = { loadedAt: Date.now(), files: findWorkspaceFiles() };
    }
    return this.cache.files;
  }
}

async function findWorkspaceFiles(): Promise<Map<string, vscode.Uri>> {
  const uris = await vscode.workspace.findFiles("**/*", EXCLUDED, MAX_FILES);
  return new Map(uris.map(uri => [vscode.workspace.asRelativePath(uri), uri]));
}
