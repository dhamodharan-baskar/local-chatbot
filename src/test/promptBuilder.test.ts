import assert from "node:assert/strict";
import { test } from "node:test";
import { Attachment } from "../chat/attachments";
import { buildChatMessages, PromptInput } from "../chat/promptBuilder";

function build(input: Partial<PromptInput>) {
  return buildChatMessages({
    prompt: "question", mode: "chat", context: { openFiles: [] }, instructions: [], attachments: [],
    maxCharactersPerFile: 100, maxTotalCharacters: 1000, ...input
  });
}
const textFile = (name: string, text: string): Attachment => ({ kind: "text", name, languageId: "json", text });
const openFile = (path: string, text: string) => ({ path, languageId: "typescript", text });

test("sends only the system prompt and question when there is no context", () => {
  const messages = build({});
  assert.deepEqual(messages.map(m => m.role), ["system", "user"]);
  assert.equal(messages[1].content, "question");
});

test("orders editor context, instructions, attachments, then the question", () => {
  const messages = build({
    context: {
      activeFile: { ...openFile("a.ts", "abc"), selection: { startLine: 4, text: "b" } },
      openFiles: [openFile("b.ts", "xyz")]
    },
    instructions: [textFile("rules.md", "be kind")],
    attachments: [textFile("data.json", "{}")]
  });
  const expected = [/senior/, /^Active file: a\.ts/, /starts at line 4/, /File: b\.ts/, /rules\.md/, /^Attached file: data\.json/, /^question$/];
  assert.equal(messages.length, expected.length);
  expected.forEach((pattern, i) => assert.match(messages[i].content, pattern));
});

test("truncates files over the per-file limit", () => {
  const messages = build({ attachments: [textFile("a.json", "12345")], maxCharactersPerFile: 3 });
  assert.ok(messages[1].content.endsWith("```json\n123\n[... truncated ...]\n```"));
});

test("gives attachments space before open files when the total runs out", () => {
  const messages = build({
    context: { openFiles: [openFile("b.ts", "bbbb")] }, attachments: [textFile("a.json", "aaaa")], maxTotalCharacters: 5
  });
  assert.match(messages[1].content, /\nb\n\[\.\.\. truncated/);
  assert.match(messages[2].content, /\naaaa\n```$/);
});

test("does not repeat an open file that is also attached", () => {
  const messages = build({ context: { openFiles: [openFile("a.json", "1")] }, attachments: [textFile("a.json", "1")] });
  assert.equal(messages.length, 3);
});

test("sends images with the question", () => {
  const question = build({ attachments: [{ kind: "image", name: "ui.png", base64: "QUJD" }] }).at(-1);
  assert.deepEqual(question?.images, ["QUJD"]);
  assert.match(question?.content ?? "", /ui\.png/);
});

test("adds planning rules only in plan mode", () => {
  assert.match(build({ mode: "plan" })[1].content, /Plan mode/);
  assert.equal(build({ mode: "chat" }).length, 2);
});

test("explains the edit format right before the question, only in edit mode", () => {
  const messages = build({ mode: "edit", attachments: [textFile("a.json", "1")] });
  assert.match(messages.at(-2)?.content ?? "", /<<<<<<< SEARCH/);
  assert.doesNotMatch(messages[0].content, /only suggest/);
  assert.match(build({ mode: "chat" })[0].content, /only suggest/);
});
