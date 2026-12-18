import type { DeckManifest } from "../model/deck-manifest";

export interface DeckWorkspace {
  readonly manifest: DeckManifest;
  readSlide(slideId: string): Promise<string>;
  writeSlide(slideId: string, html: string): Promise<void>;
  saveManifest(manifest: DeckManifest): Promise<void>;
}

export interface DeckRepository {
  openDirectory(): Promise<DeckWorkspace>;
}
