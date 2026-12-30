"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const ollamaClient_1 = require("../llm/ollamaClient");
function mockResponse(t, chunks, status = 200) {
    const encoder = new TextEncoder();
    const body = new ReadableStream({
        start(controller) {
            chunks.forEach(chunk => controller.enqueue(encoder.encode(chunk)));
            controller.close();
        }
    });
    return t.mock.method(globalThis, "fetch", async () => new Response(body, { status }));
}
async function collect() {
    const tokens = [];
    await new ollamaClient_1.OllamaClient("http://host/", "m", 8192).streamChat([], token => tokens.push(token));
    return tokens;
}
(0, node_test_1.test)("reassembles JSON lines split across network chunks", async (t) => {
    const fetchMock = mockResponse(t, ['{"message":{"con', 'tent":"Hel"}}\n{"message":{"content":"lo"}}\n', '{"done":true}']);
    strict_1.default.deepEqual(await collect(), ["Hel", "lo"]);
    strict_1.default.equal(fetchMock.mock.calls[0].arguments[0], "http://host/api/chat");
});
(0, node_test_1.test)("rejects on HTTP errors", async (t) => {
    mockResponse(t, ["boom"], 500);
    await strict_1.default.rejects(collect(), /500: boom/);
});
(0, node_test_1.test)("explains how to install a missing model", async (t) => {
    mockResponse(t, ["not found"], 404);
    await strict_1.default.rejects(collect(), /ollama pull m/);
});
(0, node_test_1.test)("rejects on errors reported mid-stream", async (t) => {
    mockResponse(t, ['{"message":{"content":"a"}}\n{"error":"out of memory"}\n']);
    await strict_1.default.rejects(collect(), /out of memory/);
});
//# sourceMappingURL=ollamaClient.test.js.map