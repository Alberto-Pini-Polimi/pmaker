import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import {
  DECK_MANIFEST_FILENAME,
  DeckFormatError,
  isSafeRelativePath,
  parseDeckManifest,
  validateDeckManifest
} from "../../core/model/deck-manifest";
import type { PmakerDocument, PmakerFile } from "../../core/model/pmaker-document";
import type { PmakerCodec } from "../../core/ports/pmaker-codec";

const MAX_COMPRESSED_ARCHIVE_BYTES = 256 * 1024 * 1024;
const MAX_ARCHIVE_ENTRIES = 5_000;
const MAX_ARCHIVE_ENTRY_BYTES = 128 * 1024 * 1024;
const MAX_TOTAL_UNCOMPRESSED_BYTES = 512 * 1024 * 1024;

export class FflateArchiveCodec implements PmakerCodec {
  decode(bytes: Uint8Array): PmakerDocument {
    if (bytes.byteLength > MAX_COMPRESSED_ARCHIVE_BYTES) {
      throw new DeckFormatError("The .pmaker archive exceeds the 256 MiB compressed size limit.");
    }

    let unpacked: Record<string, Uint8Array>;
    let totalUncompressedBytes = 0;
    let entryCount = 0;
    let rejectedArchiveReason: string | undefined;

    try {
      unpacked = unzipSync(bytes, {
        filter: (entry) => {
          entryCount += 1;
          if (entryCount > MAX_ARCHIVE_ENTRIES) {
            rejectedArchiveReason = "The .pmaker archive contains more than 5,000 entries.";
            return false;
          }

          if (!Number.isSafeInteger(entry.originalSize) || entry.originalSize < 0) {
            rejectedArchiveReason = `The .pmaker archive contains an entry with an invalid size: ${entry.name}.`;
            return false;
          }

          if (entry.originalSize > MAX_ARCHIVE_ENTRY_BYTES) {
            rejectedArchiveReason = `The .pmaker archive entry exceeds the 128 MiB size limit: ${entry.name}.`;
            return false;
          }

          if (totalUncompressedBytes + entry.originalSize > MAX_TOTAL_UNCOMPRESSED_BYTES) {
            rejectedArchiveReason = "The .pmaker archive exceeds the 512 MiB total extracted size limit.";
            return false;
          }

          totalUncompressedBytes += entry.originalSize;
          return true;
        }
      });
    } catch {
      throw new DeckFormatError(
        rejectedArchiveReason ?? "The selected file is not a readable .pmaker archive."
      );
    }

    if (rejectedArchiveReason) {
      throw new DeckFormatError(rejectedArchiveReason);
    }

    const manifestBytes = unpacked[DECK_MANIFEST_FILENAME];
    if (!manifestBytes) {
      throw new DeckFormatError(
        `The .pmaker archive must contain ${DECK_MANIFEST_FILENAME} at its root.`
      );
    }

    const manifest = parseDeckManifest(strFromU8(manifestBytes));
    const files: PmakerFile[] = [];

    for (const [path, data] of Object.entries(unpacked)) {
      if (path === DECK_MANIFEST_FILENAME || path.endsWith("/")) continue;

      if (!isSafeRelativePath(path)) {
        throw new DeckFormatError(`Unsafe path found in archive: ${path}.`);
      }

      files.push({ path, data });
    }

    ensureReferencedFilesExist(manifest, files);
    return { manifest, files };
  }

  encode(document: PmakerDocument): Uint8Array {
    validateDeckManifest(document.manifest);

    const entries: Record<string, Uint8Array> = Object.create(null) as Record<
      string,
      Uint8Array
    >;
    entries[DECK_MANIFEST_FILENAME] = strToU8(
      JSON.stringify(document.manifest, null, 2) + "\n"
    );

    const seenPaths = new Set<string>([DECK_MANIFEST_FILENAME]);

    for (const file of document.files) {
      if (!isSafeRelativePath(file.path) || seenPaths.has(file.path)) {
        throw new DeckFormatError(`Invalid or duplicate archive path: ${file.path}.`);
      }

      entries[file.path] = file.data;
      seenPaths.add(file.path);
    }

    ensureReferencedFilesExist(document.manifest, document.files);
    return zipSync(entries, { level: 6 });
  }
}

function ensureReferencedFilesExist(
  manifest: PmakerDocument["manifest"],
  files: PmakerFile[]
): void {
  const available = new Set(files.map((file) => file.path));

  for (const chapter of manifest.chapters) {
    for (const slide of chapter.slides) {
      if (!available.has(slide.file)) {
        throw new DeckFormatError(
          `The .pmaker archive is missing the slide file: ${slide.file}.`
        );
      }
    }
  }

  if (manifest.theme && !available.has(manifest.theme)) {
    throw new DeckFormatError(
      `The .pmaker archive is missing the theme file: ${manifest.theme}.`
    );
  }
}
