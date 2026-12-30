/** One change the model asked for. An empty search means "create this file". */
export interface FileEdit {
  path: string;
  search: string[];
  replace: string[];
}

const SEARCH = /^<{5,9} ?SEARCH\s*$/;
const DIVIDER = /^={5,9}\s*$/;
const REPLACE = /^>{5,9} ?REPLACE\s*$/;
const FILE = /^[\s*#`]*FILE:\s*(.+?)[\s*`]*$/i;

/** Reads the edit blocks described in the edit prompt. Text around the blocks is ignored. */
export function parseFileEdits(reply: string): FileEdit[] {
  const edits: FileEdit[] = [];
  let path: string | undefined;
  let edit: FileEdit | undefined;
  let part: "search" | "replace" = "search";

  for (const line of reply.split(/\r?\n/)) {
    if (!edit) {
      const file = FILE.exec(line);
      if (file) path = file[1].replace(/^[`*]+/, "");
      if (!SEARCH.test(line)) continue;
      if (!path) throw new Error("the reply did not say which file to change");
      edit = { path, search: [], replace: [] };
      part = "search";
    } else if (part === "search" && DIVIDER.test(line)) {
      part = "replace";
    } else if (part === "replace" && REPLACE.test(line)) {
      edits.push(withoutFences(edit));
      edit = undefined;
    } else {
      edit[part].push(line);
    }
  }
  if (edit) throw new Error(`the reply ended in the middle of a change to ${edit.path}`);
  return edits;
}

export function isNewFile(edit: FileEdit): boolean {
  return edit.search.every(line => line.trim() === "");
}

/** Replaces the searched lines. Throws unless they occur exactly once, so an edit never lands in the wrong place. */
export function applyFileEdit(text: string, { path, search, replace }: FileEdit): string {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  let matches = findLines(lines, search, isSameCode);
  if (matches.length === 0) matches = findLines(lines, search, isSameCodeShifted);

  if (matches.length === 0) throw new Error(`the code to replace was not found in ${path}`);
  if (matches.length > 1) throw new Error(`the code to replace occurs ${matches.length} times in ${path}`);
  const [start] = matches;
  const indent = missingIndent(lines.slice(start, start + search.length), search);
  lines.splice(start, search.length, ...replace.map(line => (line.trim() ? indent + line : line)));
  return lines.join(eol);
}

type Comparison = (found: string[], search: string[]) => boolean;

function findLines(lines: string[], search: string[], isMatch: Comparison): number[] {
  const starts: number[] = [];
  for (let start = 0; start + search.length <= lines.length; start++) {
    if (isMatch(lines.slice(start, start + search.length), search)) starts.push(start);
  }
  return starts;
}

/** Models often drop trailing spaces, so those do not count. */
function isSameCode(found: string[], search: string[]): boolean {
  return search.every((line, i) => found[i].trimEnd() === line.trimEnd());
}

/** Models also move a nested block to the left. That is safe to undo when every line moved equally far. */
function isSameCodeShifted(found: string[], search: string[]): boolean {
  const indent = missingIndent(found, search);
  return search.every((line, i) => found[i].trimEnd() === (line.trim() ? indent + line.trimEnd() : ""));
}

/** The indentation the first line of code has in the file but not in the search. */
function missingIndent(found: string[], search: string[]): string {
  const first = search.findIndex(line => line.trim() !== "");
  if (first === -1) return "";
  const width = (line: string) => line.length - line.trimStart().length;
  return found[first].slice(0, Math.max(0, width(found[first]) - width(search[first])));
}

/** Models like to wrap the code in a Markdown fence, which is not part of the file. */
function withoutFences(edit: FileEdit): FileEdit {
  const { path, search, replace } = edit;
  const isFenced = (lines: string[]) => lines.length > 1 && /^```[\w+-]*\s*$/.test(lines[0]) && lines.at(-1)?.trim() === "```";
  const isEmpty = (lines: string[]) => lines.every(line => line.trim() === "");
  // Requiring both sides keeps edits to the fences of a Markdown file intact.
  if (![search, replace].every(lines => isFenced(lines) || isEmpty(lines))) return edit;
  if (isFenced(search) && isFenced(replace) && search[0] !== replace[0]) return edit;
  const unwrap = (lines: string[]) => (isFenced(lines) ? lines.slice(1, -1) : lines);
  return { path, search: unwrap(search), replace: unwrap(replace) };
}
