/** A request to write or modify one slide. */
export interface AiGenerationRequest {
  system: string;
  user: string;
}

export interface AiGenerationOptions {
  signal: AbortSignal;
  /** Receives the text as it is written, for progress display. */
  onText?: (chunk: string) => void;
}

/** Something that can run a prompt with Claude and return its full answer. */
export interface AiGenerator {
  generate(request: AiGenerationRequest, options: AiGenerationOptions): Promise<string>;
}

/** Errors meant to be shown to the person as they are (already translated). */
export class AiGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiGenerationError";
  }
}
