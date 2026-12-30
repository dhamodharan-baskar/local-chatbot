"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_worker_threads_1 = require("node:worker_threads");
/** Worker entry point: receives PDF bytes, posts back the text of each page. */
async function run() {
    // unpdf is ESM-only, hence import() instead of a static import.
    const { extractText } = await import("unpdf");
    const { text } = await extractText(new Uint8Array(node_worker_threads_1.workerData), { mergePages: false });
    node_worker_threads_1.parentPort?.postMessage(text);
}
void run();
//# sourceMappingURL=pdfWorker.js.map