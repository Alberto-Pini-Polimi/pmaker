import type { AiGenerationOptions, AiGenerationRequest, AiGenerator } from "../../core/ports/ai-generator";

export const DEFAULT_CLAUDE_MODEL = "claude-opus-5-5";

export type ClaudeEffort = "low" | "medium" | "high" | "xhigh" | "max";

export interface ClaudeApiSettings {
  apiKey: string;
  model: string;
  effort: ClaudeEffort;
}

/**
 * Calls the Claude API directly from the browser with the person's own API
 * key. The key never leaves this browser except towards api.anthropic.com.
 * The SDK is loaded only when the API mode is used.
 */
export class ClaudeApiGenerator implements AiGenerator {
  constructor(private readonly settings: ClaudeApiSettings) {}

  private async client() {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    return new Anthropic({ apiKey: this.settings.apiKey, dangerouslyAllowBrowser: true });
  }

  /** Checks the key and the model without generating anything. */
  async check(): Promise<void> {
    const client = await this.client();
    await client.models.retrieve(this.settings.model);
  }

  async generate(request: AiGenerationRequest, options: AiGenerationOptions): Promise<string> {
    const client = await this.client();
    const stream = client.beta.messages.stream(
      {
        model: this.settings.model,
        max_tokens: 64000,
        // If a safety classifier declines, the API retries on a suitable model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: this.settings.effort },
        system: request.system,
        messages: [{ role: "user", content: request.user }]
      },
      { signal: options.signal }
    );
    if (options.onText) stream.on("text", (text) => options.onText!(text));

    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      throw new ClaudeStopError("refusal");
    }
    if (message.stop_reason === "max_tokens") {
      throw new ClaudeStopError("max_tokens");
    }
    return message.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("");
  }
}

/** The model stopped without a usable answer. */
export class ClaudeStopError extends Error {
  constructor(public readonly reason: "refusal" | "max_tokens") {
    super(reason);
    this.name = "ClaudeStopError";
  }
}
