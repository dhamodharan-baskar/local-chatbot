"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const promptBuilder_1 = require("./promptBuilder");
/** Room kept free for the reply and the fixed parts of the prompt. */
const RESERVED_TOKENS = 3072;
/** Deliberately low estimate: code averages three to four characters per token. */
const CHARACTERS_PER_TOKEN = 3;
/** Answers one question: gather context, build the prompt, stream the reply. Knows nothing about the UI. */
class ChatService {
    dependencies;
    sources = new Map();
    constructor(dependencies) {
        this.dependencies = dependencies;
    }
    get attachments() {
        return [...this.sources.values()];
    }
    attach(source) {
        this.sources.set(source.name, source);
    }
    detach(name) {
        this.sources.delete(name);
    }
    /** Streams the reply and also returns it as a whole. */
    async ask(prompt, mode, onToken) {
        const settings = this.dependencies.readSettings();
        const [context, instructions, attached, mentioned] = await Promise.all([
            this.dependencies.collectContext(settings),
            readAll(this.attachments.filter(source => source.asInstructions)),
            readAll(this.attachments.filter(source => !source.asInstructions)),
            this.dependencies.readMentionedFiles(prompt)
        ]);
        const attachments = [...attached, ...mentioned.filter(file => !this.sources.has(file.name))];
        const messages = (0, promptBuilder_1.buildChatMessages)({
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
exports.ChatService = ChatService;
function readAll(sources) {
    return Promise.all(sources.map(source => source.read()));
}
//# sourceMappingURL=chatService.js.map