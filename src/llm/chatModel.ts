export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
  /** Base64-encoded images. Only vision models accept them. */
  images?: string[];
}

/** What the chat layer needs from an LLM. Ollama is one implementation. */
export interface ChatModel {
  streamChat(messages: ChatMessage[], onToken: (token: string) => void): Promise<void>;
}
