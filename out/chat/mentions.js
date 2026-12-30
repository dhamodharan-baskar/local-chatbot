"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findMentionedPaths = findMentionedPaths;
exports.rankPaths = rankPaths;
/** Finds which of the known paths are written as @path in the prompt. Paths may contain spaces. */
function findMentionedPaths(prompt, knownPaths) {
    return knownPaths.filter(path => {
        const mention = `@${path}`;
        for (let start = prompt.indexOf(mention); start !== -1; start = prompt.indexOf(mention, start + 1)) {
            const before = prompt.slice(0, start);
            const after = prompt.slice(start + mention.length);
            // "@src/a.ts" must not match inside "me@src/a.ts" or "@src/a.tsx", but may end a sentence.
            if (/(^|[\s("'`])$/.test(before) && !/^([\w/-]|\.\w)/.test(after))
                return true;
        }
        return false;
    });
}
/** Best matches first: file name prefix, then file name, then anywhere in the path. */
function rankPaths(query, paths, limit) {
    const needle = query.toLowerCase();
    const score = (path) => {
        const lowerPath = path.toLowerCase();
        const fileName = lowerPath.slice(lowerPath.lastIndexOf("/") + 1);
        if (fileName.startsWith(needle))
            return 0;
        if (fileName.includes(needle))
            return 1;
        return lowerPath.includes(needle) ? 2 : Infinity;
    };
    return paths
        .map(path => ({ path, score: score(path) }))
        .filter(match => match.score !== Infinity)
        .sort((a, b) => a.score - b.score || a.path.length - b.path.length || a.path.localeCompare(b.path))
        .slice(0, limit)
        .map(match => match.path);
}
//# sourceMappingURL=mentions.js.map