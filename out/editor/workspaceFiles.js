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
exports.WorkspaceFiles = void 0;
const vscode = __importStar(require("vscode"));
const mentions_1 = require("../chat/mentions");
const attachmentReader_1 = require("./attachmentReader");
const EXCLUDED = "**/{node_modules,.git,out,dist,build,coverage}/**";
const MAX_FILES = 10000;
const MAX_SUGGESTIONS = 20;
const CACHE_MS = 5000;
/** Resolves @mentions. Only files inside the workspace can be mentioned. */
class WorkspaceFiles {
    cache;
    async suggest(query) {
        return (0, mentions_1.rankPaths)(query, [...(await this.list()).keys()], MAX_SUGGESTIONS);
    }
    async readMentioned(prompt) {
        if (!prompt.includes("@"))
            return [];
        const files = await this.list();
        const paths = (0, mentions_1.findMentionedPaths)(prompt, [...files.keys()]);
        return Promise.all(paths.map(path => (0, attachmentReader_1.readAttachment)(files.get(path))));
    }
    /** Cached briefly, because suggestions are requested on every keystroke. */
    list() {
        if (!this.cache || Date.now() - this.cache.loadedAt > CACHE_MS) {
            this.cache = { loadedAt: Date.now(), files: findWorkspaceFiles() };
        }
        return this.cache.files;
    }
}
exports.WorkspaceFiles = WorkspaceFiles;
async function findWorkspaceFiles() {
    const uris = await vscode.workspace.findFiles("**/*", EXCLUDED, MAX_FILES);
    return new Map(uris.map(uri => [vscode.workspace.asRelativePath(uri), uri]));
}
//# sourceMappingURL=workspaceFiles.js.map