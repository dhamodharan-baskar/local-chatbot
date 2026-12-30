import * as path from "node:path";
import { Worker } from "node:worker_threads";

/** Extracts the text layer of a PDF. Scanned pages are pictures, so they have none. */
export async function extractPdfText(data: Uint8Array): Promise<string> {
  const pages = await readPages(data);
  if (!pages.some(page => page.trim())) throw new Error("this PDF has no selectable text (it may be a scan)");
  return pages.map((page, index) => `[Page ${index + 1}]\n${page}`).join("\n\n");
}

/**
 * Runs in a worker because the PDF library assigns to `navigator`, which VS Code makes read-only
 * in the extension host. It also keeps large PDFs from blocking the extension.
 */
async function readPages(data: Uint8Array): Promise<string[]> {
  const worker = new Worker(path.join(__dirname, "pdfWorker.js"), { workerData: data });
  try {
    return await new Promise<string[]>((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", () => reject(new Error("the PDF reader stopped unexpectedly")));
    });
  } finally {
    void worker.terminate();
  }
}
