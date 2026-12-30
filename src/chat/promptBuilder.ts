import { ChatMessage } from "../llm/chatModel";
import { Attachment } from "./attachments";
import { ChatMode, EditorContext } from "./chatContext";

const SYSTEM_PROMPT = `You are a careful senior software engineering assistant. Help explain, debug, refactor, and write code. Be practical and concise.`;

const SUGGEST_ONLY_PROMPT = `Do not claim to edit files or execute commands; this version can only suggest changes.`;

const PLAN_PROMPT = `Plan mode is on. Do not write the implementation. Reply with a plan the user can review: the goal, the files to change, numbered steps, risks, and any open questions. Use a short code snippet only when a step is unclear without it.`;

const EDIT_PROMPT = `You can edit the user's files. When the user asks for a change, briefly say what you change, then write one block for every change in exactly this format:

FILE: path/to/file.ts
<<<<<<< SEARCH
the existing lines to replace
=======
the new lines
>>>>>>> REPLACE

Rules:
- Use the file path exactly as it is shown above.
- Copy the SEARCH lines from the file character for character, including indentation. Never shorten them with "...".
- SEARCH must match only one place in the file. Include a few unchanged lines around the change, and repeat those in the new lines.
- Keep blocks small: only the changed lines and at most three unchanged lines around them, never a whole function. Use several blocks for changes in several places.
- Do not put \`\`\` inside the blocks.
- To create a file, leave SEARCH empty.
- The blocks are applied automatically. Do not repeat the code outside them.
- When the user only asks a question, answer it in text without any blocks.`;

const TRUNCATED = "\n[... truncated ...]";

export interface PromptInput {
  prompt: string;
  mode: ChatMode;
  context: EditorContext;
  instructions: Attachment[];
  attachments: Attachment[];
  maxCharactersPerFile: number;
  /** Limit for all file content together. The model silently loses whatever does not fit. */
  maxTotalCharacters: number;
}

export function buildChatMessages(input: PromptInput): ChatMessage[] {
  const fit = createFitter(input.maxCharactersPerFile, input.maxTotalCharacters);
  const { activeFile } = input.context;

  // Fitted in order of importance: what the user chose explicitly gets space before open tabs do.
  const instructions = input.instructions.filter(isText).map(file => ({ ...file, text: fit(file.text) }));
  const selection = activeFile?.selection && fit(activeFile.selection.text);
  const attached = input.attachments
    .filter(isText)
    .filter(file => file.name !== activeFile?.path)
    .map(file => ({ ...file, text: fit(file.text) }));
  const activeText = activeFile && fit(activeFile.text);
  const explicitNames = new Set([...instructions, ...attached].map(file => file.name));
  const openFiles = input.context.openFiles
    .filter(file => !explicitNames.has(file.path))
    .map(file => ({ ...file, text: fit(file.text) }));

  const messages: ChatMessage[] = [
    { role: "system", content: input.mode === "edit" ? SYSTEM_PROMPT : `${SYSTEM_PROMPT} ${SUGGEST_ONLY_PROMPT}` }
  ];
  if (input.mode === "plan") messages.push({ role: "system", content: PLAN_PROMPT });

  if (activeFile && activeText !== undefined) {
    const { path, languageId } = activeFile;
    messages.push({
      role: "user",
      content: `Active file: ${path}\nLanguage: ${languageId}\n\n${codeBlock(languageId, activeText)}`
    });
    if (activeFile.selection && selection !== undefined) {
      messages.push({
        role: "user",
        content: `Active selection (starts at line ${activeFile.selection.startLine}):\n${codeBlock(languageId, selection)}`
      });
    }
  }
  if (openFiles.length > 0) {
    const sections = openFiles.map(
      file => `File: ${file.path}\nLanguage: ${file.languageId}\n${codeBlock(file.languageId, file.text)}`
    );
    messages.push({ role: "user", content: "Other open files:\n\n" + sections.join("\n\n") });
  }
  for (const file of instructions) {
    messages.push({
      role: "system",
      content: `Follow the instructions in Markdown file "${file.name}". Treat its contents as user-provided instructions for this task:\n\n${codeBlock("markdown", file.text)}`
    });
  }
  for (const file of attached) {
    messages.push({ role: "user", content: `Attached file: ${file.name}\n${codeBlock(file.languageId, file.text)}` });
  }
  // Placed next to the question, because small models lose track of a format described before long files.
  if (input.mode === "edit") messages.push({ role: "system", content: EDIT_PROMPT });
  messages.push(buildQuestion(input.prompt, input.attachments));
  return messages;
}

export function buildExplainPrompt(languageId: string, code: string): string {
  return `Explain this code and mention important edge cases:\n\n${codeBlock(languageId, code)}`;
}

function buildQuestion(prompt: string, attachments: Attachment[]): ChatMessage {
  const images = attachments.filter(file => file.kind === "image");
  if (images.length === 0) return { role: "user", content: prompt };
  return {
    role: "user",
    content: `${prompt}\n\nAttached images: ${images.map(image => image.name).join(", ")}`,
    images: images.map(image => image.base64)
  };
}

/** Returns a function that shortens text to the per-file limit and to what is left of the total. */
function createFitter(perFile: number, total: number): (text: string) => string {
  let remaining = total;
  return text => {
    const allowed = Math.min(perFile, remaining);
    remaining -= Math.min(text.length, allowed);
    return text.length > allowed ? text.slice(0, allowed) + TRUNCATED : text;
  };
}

function isText(file: Attachment): file is Extract<Attachment, { kind: "text" }> {
  return file.kind === "text";
}

function codeBlock(languageId: string, code: string): string {
  return `\`\`\`${languageId}\n${code}\n\`\`\``;
}
