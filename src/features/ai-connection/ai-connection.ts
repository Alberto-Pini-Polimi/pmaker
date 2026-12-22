import {
  ClaudeApiGenerator,
  DEFAULT_CLAUDE_MODEL,
  type ClaudeEffort
} from "../../adapters/ai/claude-api-generator";
import { ClaudeCodeLocalGenerator } from "../../adapters/ai/claude-code-local-generator";
import type { AiGenerator } from "../../core/ports/ai-generator";

/** The Claude subscription goes through a bridge that only `npm run dev` starts: a published PMaker does not offer it. */
export const SUBSCRIPTION_AVAILABLE: boolean = import.meta.env.DEV;

export type AiConnectionMode = "off" | "subscription" | "api-key";
export type AiConnectionState = "off" | "checking" | "connected" | "error";

export interface AiConnectionSettings {
  mode: AiConnectionMode;
  model: string;
  effort: ClaudeEffort;
  claudePath: string;
  rememberKey: boolean;
}

const SETTINGS_KEY = "pmaker-ai-settings";
const API_KEY_KEY = "pmaker-ai-key-anthropic";

export const CLAUDE_MODELS: ReadonlyArray<{ id: string; label: string }> = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" }
];

const DEFAULT_SETTINGS: AiConnectionSettings = {
  mode: "off",
  model: DEFAULT_CLAUDE_MODEL,
  effort: "medium",
  claudePath: "",
  rememberKey: false
};

/**
 * Holds how PMaker reaches Claude. Preferences live in localStorage; the API
 * key stays in memory for this tab only, unless the person asks to remember it.
 */
export class AiConnection {
  private settings: AiConnectionSettings;
  private apiKey = "";
  private state: AiConnectionState = "off";
  private detail = "";
  private readonly listeners = new Set<() => void>();

  constructor() {
    this.settings = readSettings();
    if (this.settings.rememberKey) {
      try {
        this.apiKey = localStorage.getItem(API_KEY_KEY) ?? "";
      } catch {
        this.apiKey = "";
      }
    }
  }

  getSettings(): AiConnectionSettings {
    return { ...this.settings };
  }

  hasApiKey(): boolean {
    return this.apiKey.length > 0;
  }

  getState(): { state: AiConnectionState; detail: string; mode: AiConnectionMode } {
    return { state: this.state, detail: this.detail, mode: this.settings.mode };
  }

  isConnected(): boolean {
    return this.state === "connected";
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Saves new settings; `apiKey` undefined keeps the current key. */
  update(settings: AiConnectionSettings, apiKey?: string): void {
    this.settings = { ...settings };
    if (apiKey !== undefined) this.apiKey = apiKey.trim();
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
      if (this.settings.rememberKey && this.apiKey) localStorage.setItem(API_KEY_KEY, this.apiKey);
      else localStorage.removeItem(API_KEY_KEY);
    } catch {
      // Preferences stay for this tab only.
    }
    this.setState(this.settings.mode === "off" ? "off" : "checking", "");
  }

  /** Verifies the connection and updates the state. Returns the state. */
  async check(): Promise<AiConnectionState> {
    const mode = this.settings.mode;
    if (mode === "off") {
      this.setState("off", "");
      return this.state;
    }
    this.setState("checking", "");

    if (mode === "subscription") {
      const status = await ClaudeCodeLocalGenerator.status(this.settings.claudePath);
      if (this.settings.mode !== mode) return this.state;
      if (!status) this.setState("error", "bridge-missing");
      else if (!status.available) this.setState("error", status.userPathInvalid ? "path-invalid" : "claude-missing");
      else this.setState("connected", status.version ?? "");
      return this.state;
    }

    if (!this.apiKey) {
      this.setState("error", "key-missing");
      return this.state;
    }
    try {
      await new ClaudeApiGenerator({ apiKey: this.apiKey, model: this.settings.model, effort: this.settings.effort }).check();
      if (this.settings.mode === mode) this.setState("connected", "");
    } catch (error) {
      const status = (error as { status?: number }).status;
      this.setState("error", status === 401 ? "key-invalid" : status === 404 ? "model-missing" : "network");
    }
    return this.state;
  }

  /** The generator to use now, or undefined when nothing is connected. */
  generator(): AiGenerator | undefined {
    if (this.state !== "connected") return undefined;
    if (this.settings.mode === "subscription") {
      return new ClaudeCodeLocalGenerator({
        model: this.settings.model,
        effort: this.settings.effort,
        claudePath: this.settings.claudePath
      });
    }
    if (this.settings.mode === "api-key" && this.apiKey) {
      return new ClaudeApiGenerator({ apiKey: this.apiKey, model: this.settings.model, effort: this.settings.effort });
    }
    return undefined;
  }

  private setState(state: AiConnectionState, detail: string): void {
    this.state = state;
    this.detail = detail;
    this.listeners.forEach((listener) => listener());
  }
}

function readSettings(): AiConnectionSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null") as Partial<AiConnectionSettings> | null;
    if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
    return {
      mode: (raw.mode === "subscription" && SUBSCRIPTION_AVAILABLE) || raw.mode === "api-key" ? raw.mode : "off",
      model: CLAUDE_MODELS.some((model) => model.id === raw.model) ? raw.model! : DEFAULT_CLAUDE_MODEL,
      effort: ["low", "medium", "high", "xhigh", "max"].includes(raw.effort ?? "") ? raw.effort! : "medium",
      claudePath: typeof raw.claudePath === "string" ? raw.claudePath : "",
      rememberKey: raw.rememberKey === true
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
