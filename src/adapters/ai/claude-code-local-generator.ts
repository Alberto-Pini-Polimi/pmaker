import type { AiGenerationOptions, AiGenerationRequest, AiGenerator } from "../../core/ports/ai-generator";

export interface ClaudeCodeStatus {
  available: boolean;
  path: string | null;
  version: string | null;
  userPathInvalid?: boolean;
}

/**
 * Uses the Claude subscription signed in to Claude Code on this computer,
 * through the local bridge of `npm run dev` (tools/claude-code-bridge.ts).
 */
export class ClaudeCodeLocalGenerator implements AiGenerator {
  constructor(
    private readonly settings: { model?: string; effort?: string; claudePath?: string }
  ) {}

  /** Undefined when the local bridge is not running (static build, other server). */
  static async status(claudePath = ""): Promise<ClaudeCodeStatus | undefined> {
    try {
      const response = await fetch(
        "./api/claude-code/status" + (claudePath ? `?path=${encodeURIComponent(claudePath)}` : ""),
        { cache: "no-store" }
      );
      if (!response.ok || !(response.headers.get("content-type") ?? "").includes("json")) return undefined;
      return await response.json() as ClaudeCodeStatus;
    } catch {
      return undefined;
    }
  }

  async generate(request: AiGenerationRequest, options: AiGenerationOptions): Promise<string> {
    const response = await fetch("./api/claude-code/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system: request.system,
        user: request.user,
        model: this.settings.model ?? "",
        effort: this.settings.effort ?? "",
        claudePath: this.settings.claudePath ?? ""
      }),
      signal: options.signal
    });

    if (!response.ok || !response.body) {
      let message = `HTTP ${response.status}`;
      try {
        message = ((await response.json()) as { error?: string }).error ?? message;
      } catch {
        // Keep the HTTP status.
      }
      throw new Error(message);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let streamed = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let boundary: number;
      while ((boundary = buffer.indexOf("\n\n")) >= 0) {
        const chunk = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const data = chunk.split("\n").filter((line) => line.startsWith("data: ")).map((line) => line.slice(6)).join("");
        if (!data) continue;
        const event = JSON.parse(data) as { type: string; text?: string; message?: string };
        if (event.type === "text" && event.text) {
          streamed += event.text;
          options.onText?.(event.text);
        } else if (event.type === "done") {
          return event.text || streamed;
        } else if (event.type === "error") {
          throw new Error(event.message || "Claude Code error");
        }
      }
    }
    throw new Error("The connection to Claude Code ended before the answer was complete.");
  }
}
