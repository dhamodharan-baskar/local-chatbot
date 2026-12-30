import assert from "node:assert/strict";
import { test } from "node:test";
import { applyFileEdit, isNewFile, parseFileEdits } from "../chat/fileEdits";

const block = (search: string, replace: string) => `<<<<<<< SEARCH\n${search}=======\n${replace}>>>>>>> REPLACE`;
const edit = (search: string[], replace: string[]) => ({ path: "a.ts", search, replace });

test("reads several blocks and ignores the text and fences around them", () => {
  const reply = `I rename it.\n\n**FILE: \`src/a.ts\`**\n\`\`\`ts\n${block("a\n", "b\n")}\n\`\`\`\n${block("c\n", "")}\nFILE: new.ts\n${block("", "x\n")}\nDone.`;
  const edits = parseFileEdits(reply);
  assert.deepEqual(edits, [
    { path: "src/a.ts", search: ["a"], replace: ["b"] },
    { path: "src/a.ts", search: ["c"], replace: [] },
    { path: "new.ts", search: [], replace: ["x"] }
  ]);
  assert.deepEqual(edits.map(isNewFile), [false, false, true]);
});

test("a text answer contains no edits", () => {
  assert.deepEqual(parseFileEdits("It adds two numbers.\n```ts\na + b\n```"), []);
});

test("rejects a reply that was cut off or names no file", () => {
  assert.throws(() => parseFileEdits("FILE: a.ts\n<<<<<<< SEARCH\na\n=======\nb"), /ended in the middle/);
  assert.throws(() => parseFileEdits(block("a\n", "b\n")), /which file/);
});

test("replaces lines and keeps Windows line endings", () => {
  assert.equal(applyFileEdit("a\r\nb\r\nc\r\n", edit(["b"], ["x", "y"])), "a\r\nx\r\ny\r\nc\r\n");
});

test("ignores trailing spaces", () => {
  assert.equal(applyFileEdit("a  \nb", edit(["a"], ["x"])), "x\nb");
});

test("restores indentation when the whole block was moved to the left", () => {
  const text = "class A {\n  f() {\n    a();\n\n  }\n}";
  assert.equal(
    applyFileEdit(text, edit(["f() {", "  a();", ""], ["f() {", "  b();", ""])),
    "class A {\n  f() {\n    b();\n\n  }\n}"
  );
  assert.throws(() => applyFileEdit(text, edit(["f() {", "a();"], ["x"])), /not found/);
});

test("removes code fences the model puts inside a block", () => {
  const [changed, created, markdown] = parseFileEdits([
    "FILE: a.ts", block("```ts\na\n```\n", "```ts\nb\n```\n"),
    "FILE: b.ts", block("\n", "```ts\nb\n```\n"),
    "FILE: c.md", block("```js\na\n```\n", "```ts\na\n```\n")
  ].join("\n"));
  assert.deepEqual([changed.search, changed.replace], [["a"], ["b"]]);
  assert.deepEqual(created.replace, ["b"]);
  assert.equal(markdown.replace[0], "```ts");
});

test("rejects code that occurs more than once", () => {
  assert.throws(() => applyFileEdit("a\nb\na", edit(["a"], ["x"])), /2 times/);
});
