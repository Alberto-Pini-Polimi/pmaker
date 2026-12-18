import type { DeckManifest } from "./deck-manifest";

export interface PmakerFile {
  path: string;
  data: Uint8Array;
}

/**
 * The complete in-memory representation of a .pmaker document.
 * The manifest is serialized as deck.json by the codec.
 */
export interface PmakerDocument {
  manifest: DeckManifest;
  files: PmakerFile[];
}
