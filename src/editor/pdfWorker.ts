import { parentPort, workerData } from "node:worker_threads";

/** Worker entry point: receives PDF bytes, posts back the text of each page. */
async function run(): Promise<void> {
  // unpdf is ESM-only, hence import() instead of a static import.
  const { extractText } = await import("unpdf");
  const { text } = await extractText(new Uint8Array(workerData as Uint8Array), { mergePages: false });
  parentPort?.postMessage(text);
}

void run();
