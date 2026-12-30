import assert from "node:assert/strict";
import { test, TestContext } from "node:test";
import { OllamaClient } from "../llm/ollamaClient";

function mockResponse(t: TestContext, chunks: string[], status = 200) {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach(chunk => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    }
  });
  return t.mock.method(globalThis, "fetch", async () => new Response(body, { status }));
}

async function collect(): Promise<string[]> {
  const tokens: string[] = [];
  await new OllamaClient("http://host/", "m", 8192).streamChat([], token => tokens.push(token));
  return tokens;
}

test("reassembles JSON lines split across network chunks", async t => {
  const fetchMock = mockResponse(t, ['{"message":{"con', 'tent":"Hel"}}\n{"message":{"content":"lo"}}\n', '{"done":true}']);
  assert.deepEqual(await collect(), ["Hel", "lo"]);
  assert.equal((fetchMock.mock.calls[0].arguments as unknown[])[0], "http://host/api/chat");
});

test("rejects on HTTP errors", async t => {
  mockResponse(t, ["boom"], 500);
  await assert.rejects(collect(), /500: boom/);
});

test("explains how to install a missing model", async t => {
  mockResponse(t, ["not found"], 404);
  await assert.rejects(collect(), /ollama pull m/);
});

test("rejects on errors reported mid-stream", async t => {
  mockResponse(t, ['{"message":{"content":"a"}}\n{"error":"out of memory"}\n']);
  await assert.rejects(collect(), /out of memory/);
});
