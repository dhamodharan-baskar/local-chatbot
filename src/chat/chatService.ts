import { AssistantSettings } from "../config/settings";
import { ChatModel } from "../llm/chatModel";
import { Attachment, AttachmentSource } from "./attachments";
import { ChatMode, EditorContext } from "./chatContext";
import { buildChatMessages } from "./promptBuilder";

/** Room kept free for the reply and the fixed parts of the prompt. */
const RESERVED_TOKENS = 3072;
/** Deliberately low estimate: code averages three to four characters per token. */
const CHARACTERS_PER_TOKEN = 3;

export interface ChatServiceDependencies {
  readSettings(): AssistantSettings;
  collectContext(settings: AssistantSettings): Promise<EditorContext>;
  readMentionedFiles(prompt: string): Promise<Attachment[]>;
  createModel(settings: AssistantSettings, needsVision: boolean): ChatModel;
}

/** Answers one question: gather context, build the prompt, stream the reply. Knows nothing about the UI. */
export class ChatService {
  private readonly sources = new Map<string, AttachmentSource>();

  constructor(private readonly dependencies: ChatServiceDependencies) {}

  get attachments(): AttachmentSource[] {
    return [...this.sources.values()];
  }

  attach(source: AttachmentSource): void {
    this.sources.set(source.name, source);
  }

  detach(name: string): void {
    this.sources.delete(name);
  }

  /** Streams the reply and also returns it as a whole. */
  async ask(prompt: string, mode: ChatMode, onToken: (token: string) => void): Promise<string> {
    const settings = this.dependencies.readSettings();
    const [context, instructions, attached, mentioned] = await Promise.all([
      this.dependencies.collectContext(settings),
      readAll(this.attachments.filter(source => source.asInstructions)),
      readAll(this.attachments.filter(source => !source.asInstructions)),
      this.dependencies.readMentionedFiles(prompt)
    ]);
    const attachments = [...attached, ...mentioned.filter(file => !this.sources.has(file.name))];

    const messages = buildChatMessages({
      prompt,
      mode,
      context,
      instructions,
      attachments,
      maxCharactersPerFile: settings.maxContextCharacters,
      maxTotalCharacters: Math.max(0, settings.contextTokens - RESERVED_TOKENS) * CHARACTERS_PER_TOKEN
    });
    const needsVision = attachments.some(file => file.kind === "image");
    let reply = "";
    await this.dependencies.createModel(settings, needsVision).streamChat(messages, token => {
      reply += token;
      onToken(token);
    });
    return reply;
  }
}

function readAll(sources: AttachmentSource[]): Promise<Attachment[]> {
  return Promise.all(sources.map(source => source.read()));
}
