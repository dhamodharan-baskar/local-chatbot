import assert from "node:assert/strict";
import { test } from "node:test";
import { findMentionedPaths, rankPaths } from "../chat/mentions";

test("finds mentioned files, including paths with spaces and trailing punctuation", () => {
  const paths = ["src/a.ts", "src/a.tsx", "my notes/to do.md", "b.json"];
  assert.deepEqual(findMentionedPaths("compare @src/a.ts, and @my notes/to do.md.", paths), ["src/a.ts", "my notes/to do.md"]);
  assert.deepEqual(findMentionedPaths("fix @src/a.tsx", paths), ["src/a.tsx"]);
});

test("ignores emails, decorators and unknown files", () => {
  assert.deepEqual(findMentionedPaths("me@b.json @Injectable @missing.ts", ["b.json"]), []);
});

test("ranks file name matches above folder matches", () => {
  const paths = ["chat/index.ts", "src/myChat.ts", "src/chatService.ts", "readme.md"];
  assert.deepEqual(rankPaths("chat", paths, 10), ["src/chatService.ts", "src/myChat.ts", "chat/index.ts"]);
  assert.equal(rankPaths("", paths, 2).length, 2);
});
