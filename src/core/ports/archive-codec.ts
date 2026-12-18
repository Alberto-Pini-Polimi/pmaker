import type { DeckManifest } from "../model/deck-manifest";

export interface ArchiveFile {
  path: string;
  data: Uint8Array;
}

export interface DeckArchive {
  manifest: DeckManifest;
  files: ArchiveFile[];
}

export interface ArchiveCodec {
  decode(bytes: Uint8Array): Promise<DeckArchive>;
  encode(archive: DeckArchive): Promise<Uint8Array>;
}
