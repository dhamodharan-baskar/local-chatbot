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
exports.extractPdfText = extractPdfText;
const path = __importStar(require("node:path"));
const node_worker_threads_1 = require("node:worker_threads");
/** Extracts the text layer of a PDF. Scanned pages are pictures, so they have none. */
async function extractPdfText(data) {
    const pages = await readPages(data);
    if (!pages.some(page => page.trim()))
        throw new Error("this PDF has no selectable text (it may be a scan)");
    return pages.map((page, index) => `[Page ${index + 1}]\n${page}`).join("\n\n");
}
/**
 * Runs in a worker because the PDF library assigns to `navigator`, which VS Code makes read-only
 * in the extension host. It also keeps large PDFs from blocking the extension.
 */
async function readPages(data) {
    const worker = new node_worker_threads_1.Worker(path.join(__dirname, "pdfWorker.js"), { workerData: data });
    try {
        return await new Promise((resolve, reject) => {
            worker.once("message", resolve);
            worker.once("error", reject);
            worker.once("exit", () => reject(new Error("the PDF reader stopped unexpectedly")));
        });
    }
    finally {
        void worker.terminate();
    }
}
//# sourceMappingURL=pdfText.js.map