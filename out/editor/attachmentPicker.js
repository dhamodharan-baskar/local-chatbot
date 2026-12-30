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
exports.pickAttachments = pickAttachments;
const vscode = __importStar(require("vscode"));
const attachmentReader_1 = require("./attachmentReader");
/** Lets the user choose files. Unreadable ones are reported now rather than when a question is asked. */
async function pickAttachments(asInstructions) {
    const uris = await vscode.window.showOpenDialog({
        canSelectMany: true,
        filters: asInstructions ? { Markdown: ["md", "markdown"] } : undefined,
        title: asInstructions ? "Select Markdown Instructions" : "Attach Files"
    });
    const sources = [];
    for (const uri of uris ?? []) {
        try {
            const { name } = await (0, attachmentReader_1.readAttachment)(uri);
            sources.push({ name, asInstructions, read: () => (0, attachmentReader_1.readAttachment)(uri) });
        }
        catch (error) {
            void vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
        }
    }
    return sources;
}
//# sourceMappingURL=attachmentPicker.js.map