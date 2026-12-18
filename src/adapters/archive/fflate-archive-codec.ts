import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import {
  DECK_MANIFEST_FILENAME,
  DeckFormatError,
  isSafeRelativePath,
  parseDeckManifest,
  validateDeckManifest
} from "../../core/model/deck-manifest";
import type {
  ArchiveCodec,
  ArchiveFile,
  DeckArchive
} from "../../core/ports/archive-codec";

export class FflateArchiveCodec implements ArchiveCodec {
  async decode(bytes: Uint8Array): Promise<DeckArchive> {
    let unpacked: Record<string, Uint8Array>;

    try {
      unpacked = unzipSync(bytes);
    } catch {
      throw new DeckFormatError("The selected file is not a readable ZIP archive.");
    }

    const manifestBytes = unpacked[DECK_MANIFEST_FILENAME];
    if (!manifestBytes) {
      throw new DeckFormatError(
        `The archive must contain ${DECK_MANIFEST_FILENAME} at its root.`
      );
    }

    const manifest = parseDeckManifest(strFromU8(manifestBytes));
    const files: ArchiveFile[] = [];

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

  async encode(archive: DeckArchive): Promise<Uint8Array> {
    validateDeckManifest(archive.manifest);

    const entries: Record<string, Uint8Array> = {
      [DECK_MANIFEST_FILENAME]: strToU8(
        JSON.stringify(archive.manifest, null, 2) + "\n"
      )
    };
    const seenPaths = new Set<string>([DECK_MANIFEST_FILENAME]);

    for (const file of archive.files) {
      if (!isSafeRelativePath(file.path) || seenPaths.has(file.path)) {
        throw new DeckFormatError(`Invalid or duplicate archive path: ${file.path}.`);
      }

      entries[file.path] = file.data;
      seenPaths.add(file.path);
    }

    ensureReferencedFilesExist(archive.manifest, archive.files);
    return zipSync(entries, { level: 6 });
  }
}

function ensureReferencedFilesExist(
  manifest: DeckArchive["manifest"],
  files: ArchiveFile[]
): void {
  const available = new Set(files.map((file) => file.path));

  for (const chapter of manifest.chapters) {
    for (const slide of chapter.slides) {
      if (!available.has(slide.file)) {
        throw new DeckFormatError(
          `The archive is missing the slide file: ${slide.file}.`
        );
      }
    }
  }

  if (manifest.theme && !available.has(manifest.theme)) {
    throw new DeckFormatError(
      `The archive is missing the theme file: ${manifest.theme}.`
    );
  }
}
