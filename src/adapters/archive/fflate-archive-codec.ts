import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { withoutUnusedVideos } from "../../core/model/slide-videos";
import {
  DECK_MANIFEST_FILENAME,
  DeckFormatError,
  isSafeRelativePath,
  parseDeckManifest,
  validateDeckManifest
} from "../../core/model/deck-manifest";
import type { PmakerDocument, PmakerFile } from "../../core/model/pmaker-document";
import type { PmakerCodec } from "../../core/ports/pmaker-codec";

// No size limit (product decision of 21 Dec 2026): presentations with
// heavy images or videos must open. Only the number of entries is bounded.
const MAX_ARCHIVE_ENTRIES = 5_000;

export class FflateArchiveCodec implements PmakerCodec {
  decode(bytes: Uint8Array): PmakerDocument {
    let unpacked: Record<string, Uint8Array>;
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

    const entries = Object.create(null) as Zippable;
    entries[DECK_MANIFEST_FILENAME] = strToU8(
      JSON.stringify(document.manifest, null, 2) + "\n"
    );

    const seenPaths = new Set<string>([DECK_MANIFEST_FILENAME]);

    for (const file of withoutUnusedVideos(document.files)) {
      if (!isSafeRelativePath(file.path) || seenPaths.has(file.path)) {
        throw new DeckFormatError(`Invalid or duplicate archive path: ${file.path}.`);
      }

      // Already compressed: storing it as is saves seconds on a video.
      entries[file.path] = /\.(?:mp4|m4v|webm|mov|mp3|jpe?g|png|webp|avif|gif|woff2?)$/i.test(file.path) ? [file.data, { level: 0 }] : file.data;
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
