"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const fileEdits_1 = require("../chat/fileEdits");
const block = (search, replace) => `<<<<<<< SEARCH\n${search}=======\n${replace}>>>>>>> REPLACE`;
const edit = (search, replace) => ({ path: "a.ts", search, replace });
(0, node_test_1.test)("reads several blocks and ignores the text and fences around them", () => {
    const reply = `I rename it.\n\n**FILE: \`src/a.ts\`**\n\`\`\`ts\n${block("a\n", "b\n")}\n\`\`\`\n${block("c\n", "")}\nFILE: new.ts\n${block("", "x\n")}\nDone.`;
    const edits = (0, fileEdits_1.parseFileEdits)(reply);
    strict_1.default.deepEqual(edits, [
        { path: "src/a.ts", search: ["a"], replace: ["b"] },
        { path: "src/a.ts", search: ["c"], replace: [] },
        { path: "new.ts", search: [], replace: ["x"] }
    ]);
    strict_1.default.deepEqual(edits.map(fileEdits_1.isNewFile), [false, false, true]);
});
(0, node_test_1.test)("a text answer contains no edits", () => {
    strict_1.default.deepEqual((0, fileEdits_1.parseFileEdits)("It adds two numbers.\n```ts\na + b\n```"), []);
});
(0, node_test_1.test)("rejects a reply that was cut off or names no file", () => {
    strict_1.default.throws(() => (0, fileEdits_1.parseFileEdits)("FILE: a.ts\n<<<<<<< SEARCH\na\n=======\nb"), /ended in the middle/);
    strict_1.default.throws(() => (0, fileEdits_1.parseFileEdits)(block("a\n", "b\n")), /which file/);
});
(0, node_test_1.test)("replaces lines and keeps Windows line endings", () => {
    strict_1.default.equal((0, fileEdits_1.applyFileEdit)("a\r\nb\r\nc\r\n", edit(["b"], ["x", "y"])), "a\r\nx\r\ny\r\nc\r\n");
});
(0, node_test_1.test)("ignores trailing spaces", () => {
    strict_1.default.equal((0, fileEdits_1.applyFileEdit)("a  \nb", edit(["a"], ["x"])), "x\nb");
});
(0, node_test_1.test)("restores indentation when the whole block was moved to the left", () => {
    const text = "class A {\n  f() {\n    a();\n\n  }\n}";
    strict_1.default.equal((0, fileEdits_1.applyFileEdit)(text, edit(["f() {", "  a();", ""], ["f() {", "  b();", ""])), "class A {\n  f() {\n    b();\n\n  }\n}");
    strict_1.default.throws(() => (0, fileEdits_1.applyFileEdit)(text, edit(["f() {", "a();"], ["x"])), /not found/);
});
(0, node_test_1.test)("removes code fences the model puts inside a block", () => {
    const [changed, created, markdown] = (0, fileEdits_1.parseFileEdits)([
        "FILE: a.ts", block("```ts\na\n```\n", "```ts\nb\n```\n"),
        "FILE: b.ts", block("\n", "```ts\nb\n```\n"),
        "FILE: c.md", block("```js\na\n```\n", "```ts\na\n```\n")
    ].join("\n"));
    strict_1.default.deepEqual([changed.search, changed.replace], [["a"], ["b"]]);
    strict_1.default.deepEqual(created.replace, ["b"]);
    strict_1.default.equal(markdown.replace[0], "```ts");
});
(0, node_test_1.test)("rejects code that occurs more than once", () => {
    strict_1.default.throws(() => (0, fileEdits_1.applyFileEdit)("a\nb\na", edit(["a"], ["x"])), /2 times/);
});
//# sourceMappingURL=fileEdits.test.js.map