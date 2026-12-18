import type { ArchiveCodec, DeckArchive } from "../ports/archive-codec";

export function importPmakerArchive(
  codec: ArchiveCodec,
  bytes: Uint8Array
): Promise<DeckArchive> {
  return codec.decode(bytes);
}
