"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const promptBuilder_1 = require("../chat/promptBuilder");
function build(input) {
    return (0, promptBuilder_1.buildChatMessages)({
        prompt: "question", mode: "chat", context: { openFiles: [] }, instructions: [], attachments: [],
        maxCharactersPerFile: 100, maxTotalCharacters: 1000, ...input
    });
}
const textFile = (name, text) => ({ kind: "text", name, languageId: "json", text });
const openFile = (path, text) => ({ path, languageId: "typescript", text });
(0, node_test_1.test)("sends only the system prompt and question when there is no context", () => {
    const messages = build({});
    strict_1.default.deepEqual(messages.map(m => m.role), ["system", "user"]);
    strict_1.default.equal(messages[1].content, "question");
});
(0, node_test_1.test)("orders editor context, instructions, attachments, then the question", () => {
    const messages = build({
        context: {
            activeFile: { ...openFile("a.ts", "abc"), selection: { startLine: 4, text: "b" } },
            openFiles: [openFile("b.ts", "xyz")]
        },
        instructions: [textFile("rules.md", "be kind")],
        attachments: [textFile("data.json", "{}")]
    });
    const expected = [/senior/, /^Active file: a\.ts/, /starts at line 4/, /File: b\.ts/, /rules\.md/, /^Attached file: data\.json/, /^question$/];
    strict_1.default.equal(messages.length, expected.length);
    expected.forEach((pattern, i) => strict_1.default.match(messages[i].content, pattern));
});
(0, node_test_1.test)("truncates files over the per-file limit", () => {
    const messages = build({ attachments: [textFile("a.json", "12345")], maxCharactersPerFile: 3 });
    strict_1.default.ok(messages[1].content.endsWith("```json\n123\n[... truncated ...]\n```"));
});
(0, node_test_1.test)("gives attachments space before open files when the total runs out", () => {
    const messages = build({
        context: { openFiles: [openFile("b.ts", "bbbb")] }, attachments: [textFile("a.json", "aaaa")], maxTotalCharacters: 5
    });
    strict_1.default.match(messages[1].content, /\nb\n\[\.\.\. truncated/);
    strict_1.default.match(messages[2].content, /\naaaa\n```$/);
});
(0, node_test_1.test)("does not repeat an open file that is also attached", () => {
    const messages = build({ context: { openFiles: [openFile("a.json", "1")] }, attachments: [textFile("a.json", "1")] });
    strict_1.default.equal(messages.length, 3);
});
(0, node_test_1.test)("sends images with the question", () => {
    const question = build({ attachments: [{ kind: "image", name: "ui.png", base64: "QUJD" }] }).at(-1);
    strict_1.default.deepEqual(question?.images, ["QUJD"]);
    strict_1.default.match(question?.content ?? "", /ui\.png/);
});
(0, node_test_1.test)("adds planning rules only in plan mode", () => {
    strict_1.default.match(build({ mode: "plan" })[1].content, /Plan mode/);
    strict_1.default.equal(build({ mode: "chat" }).length, 2);
});
(0, node_test_1.test)("explains the edit format right before the question, only in edit mode", () => {
    const messages = build({ mode: "edit", attachments: [textFile("a.json", "1")] });
    strict_1.default.match(messages.at(-2)?.content ?? "", /<<<<<<< SEARCH/);
    strict_1.default.doesNotMatch(messages[0].content, /only suggest/);
    strict_1.default.match(build({ mode: "chat" })[0].content, /only suggest/);
});
//# sourceMappingURL=promptBuilder.test.js.map