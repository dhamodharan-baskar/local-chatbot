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
exports.readAttachment = readAttachment;
const vscode = __importStar(require("vscode"));
const pdfText_1 = require("./pdfText");
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);
const MAX_BYTES = 20 * 1024 * 1024;
async function readAttachment(uri) {
    const name = vscode.workspace.asRelativePath(uri);
    try {
        return await readByType(uri, name);
    }
    catch (error) {
        throw new Error(`Could not read ${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
}
async function readByType(uri, name) {
    // An open editor may hold unsaved changes that the file on disk does not have.
    const open = vscode.workspace.textDocuments.find(document => document.uri.toString() === uri.toString());
    if (open)
        return { kind: "text", name, languageId: open.languageId, text: open.getText() };
    const { size } = await vscode.workspace.fs.stat(uri);
    if (size > MAX_BYTES)
        throw new Error("the file is larger than 20 MB");
    const data = await vscode.workspace.fs.readFile(uri);
    const extension = /\.([^./\\]+)$/.exec(uri.path)?.[1].toLowerCase() ?? "";
    if (IMAGE_EXTENSIONS.has(extension)) {
        return { kind: "image", name, base64: Buffer.from(data).toString("base64") };
    }
    if (extension === "pdf") {
        return { kind: "text", name, languageId: "text", text: await (0, pdfText_1.extractPdfText)(data) };
    }
    // Text files practically never contain a zero byte; binary formats nearly always do.
    if (data.subarray(0, 8192).includes(0))
        throw new Error("this file type is not supported");
    return { kind: "text", name, languageId: extension, text: new TextDecoder().decode(data) };
}
//# sourceMappingURL=attachmentReader.js.map