"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const mentions_1 = require("../chat/mentions");
(0, node_test_1.test)("finds mentioned files, including paths with spaces and trailing punctuation", () => {
    const paths = ["src/a.ts", "src/a.tsx", "my notes/to do.md", "b.json"];
    strict_1.default.deepEqual((0, mentions_1.findMentionedPaths)("compare @src/a.ts, and @my notes/to do.md.", paths), ["src/a.ts", "my notes/to do.md"]);
    strict_1.default.deepEqual((0, mentions_1.findMentionedPaths)("fix @src/a.tsx", paths), ["src/a.tsx"]);
});
(0, node_test_1.test)("ignores emails, decorators and unknown files", () => {
    strict_1.default.deepEqual((0, mentions_1.findMentionedPaths)("me@b.json @Injectable @missing.ts", ["b.json"]), []);
});
(0, node_test_1.test)("ranks file name matches above folder matches", () => {
    const paths = ["chat/index.ts", "src/myChat.ts", "src/chatService.ts", "readme.md"];
    strict_1.default.deepEqual((0, mentions_1.rankPaths)("chat", paths, 10), ["src/chatService.ts", "src/myChat.ts", "chat/index.ts"]);
    strict_1.default.equal((0, mentions_1.rankPaths)("", paths, 2).length, 2);
});
//# sourceMappingURL=mentions.test.js.map