import { ChatMessage, ChatModel } from "./chatModel";

interface OllamaChunk {
  message?: { content?: string };
  done?: boolean;
  error?: string;
}

export class OllamaClient implements ChatModel {
  constructor(
    private readonly baseUrl: string,
    private readonly model: string,
    private readonly contextTokens: number
  ) {}

  async streamChat(messages: ChatMessage[], onToken: (token: string) => void): Promise<void> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream: true,
        // Ollama's default context is small, and it drops messages that do not fit without an error.
        options: { temperature: 0.2, num_ctx: this.contextTokens }
      })
    });
    if (response.status === 404) {
      throw new Error(`Model "${this.model}" is not installed. Run: ollama pull ${this.model}`);
    }
    if (!response.ok) throw new Error(`Ollama returned ${response.status}: ${await response.text()}`);
    if (!response.body) throw new Error("Ollama response has no readable stream.");

    await this.readStream(response.body, onToken);
  }

  /** Ollama streams one JSON object per line, and a network chunk can end mid-line. */
  private async readStream(body: ReadableStream<Uint8Array>, onToken: (token: string) => void): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) this.consumeLine(line, onToken);
      }
      if (buffer.trim()) this.consumeLine(buffer, onToken);
    } finally {
      reader.releaseLock();
    }
  }

  private consumeLine(line: string, onToken: (token: string) => void): void {
    if (!line.trim()) return;
    const chunk = JSON.parse(line) as OllamaChunk;
    if (chunk.error) throw new Error(chunk.error);
    if (chunk.message?.content) onToken(chunk.message.content);
  }
}
