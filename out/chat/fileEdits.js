"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseFileEdits = parseFileEdits;
exports.isNewFile = isNewFile;
exports.applyFileEdit = applyFileEdit;
const SEARCH = /^<{5,9} ?SEARCH\s*$/;
const DIVIDER = /^={5,9}\s*$/;
const REPLACE = /^>{5,9} ?REPLACE\s*$/;
const FILE = /^[\s*#`]*FILE:\s*(.+?)[\s*`]*$/i;
/** Reads the edit blocks described in the edit prompt. Text around the blocks is ignored. */
function parseFileEdits(reply) {
    const edits = [];
    let path;
    let edit;
    let part = "search";
    for (const line of reply.split(/\r?\n/)) {
        if (!edit) {
            const file = FILE.exec(line);
            if (file)
                path = file[1].replace(/^[`*]+/, "");
            if (!SEARCH.test(line))
                continue;
            if (!path)
                throw new Error("the reply did not say which file to change");
            edit = { path, search: [], replace: [] };
            part = "search";
        }
        else if (part === "search" && DIVIDER.test(line)) {
            part = "replace";
        }
        else if (part === "replace" && REPLACE.test(line)) {
            edits.push(withoutFences(edit));
            edit = undefined;
        }
        else {
            edit[part].push(line);
        }
    }
    if (edit)
        throw new Error(`the reply ended in the middle of a change to ${edit.path}`);
    return edits;
}
function isNewFile(edit) {
    return edit.search.every(line => line.trim() === "");
}
/** Replaces the searched lines. Throws unless they occur exactly once, so an edit never lands in the wrong place. */
function applyFileEdit(text, { path, search, replace }) {
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    const lines = text.split(/\r?\n/);
    let matches = findLines(lines, search, isSameCode);
    if (matches.length === 0)
        matches = findLines(lines, search, isSameCodeShifted);
    if (matches.length === 0)
        throw new Error(`the code to replace was not found in ${path}`);
    if (matches.length > 1)
        throw new Error(`the code to replace occurs ${matches.length} times in ${path}`);
    const [start] = matches;
    const indent = missingIndent(lines.slice(start, start + search.length), search);
    lines.splice(start, search.length, ...replace.map(line => (line.trim() ? indent + line : line)));
    return lines.join(eol);
}
function findLines(lines, search, isMatch) {
    const starts = [];
    for (let start = 0; start + search.length <= lines.length; start++) {
        if (isMatch(lines.slice(start, start + search.length), search))
            starts.push(start);
    }
    return starts;
}
/** Models often drop trailing spaces, so those do not count. */
function isSameCode(found, search) {
    return search.every((line, i) => found[i].trimEnd() === line.trimEnd());
}
/** Models also move a nested block to the left. That is safe to undo when every line moved equally far. */
function isSameCodeShifted(found, search) {
    const indent = missingIndent(found, search);
    return search.every((line, i) => found[i].trimEnd() === (line.trim() ? indent + line.trimEnd() : ""));
}
/** The indentation the first line of code has in the file but not in the search. */
function missingIndent(found, search) {
    const first = search.findIndex(line => line.trim() !== "");
    if (first === -1)
        return "";
    const width = (line) => line.length - line.trimStart().length;
    return found[first].slice(0, Math.max(0, width(found[first]) - width(search[first])));
}
/** Models like to wrap the code in a Markdown fence, which is not part of the file. */
function withoutFences(edit) {
    const { path, search, replace } = edit;
    const isFenced = (lines) => lines.length > 1 && /^```[\w+-]*\s*$/.test(lines[0]) && lines.at(-1)?.trim() === "```";
    const isEmpty = (lines) => lines.every(line => line.trim() === "");
    // Requiring both sides keeps edits to the fences of a Markdown file intact.
    if (![search, replace].every(lines => isFenced(lines) || isEmpty(lines)))
        return edit;
    if (isFenced(search) && isFenced(replace) && search[0] !== replace[0])
        return edit;
    const unwrap = (lines) => (isFenced(lines) ? lines.slice(1, -1) : lines);
    return { path, search: unwrap(search), replace: unwrap(replace) };
}
//# sourceMappingURL=fileEdits.js.map