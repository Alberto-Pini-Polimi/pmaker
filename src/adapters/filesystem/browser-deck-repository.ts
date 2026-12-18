import {
  DECK_MANIFEST_FILENAME,
  findSlide,
  parseDeckManifest,
  validateDeckManifest,
  type DeckManifest
} from "../../core/model/deck-manifest";
import type { DeckRepository, DeckWorkspace } from "../../core/ports/deck-repository";

interface WritableFile {
  write(data: string): Promise<void>;
  close(): Promise<void>;
  abort?(): Promise<void>;
}

interface FileHandleLike {
  getFile(): Promise<File>;
  createWritable(): Promise<WritableFile>;
}

interface DirectoryHandleLike {
  getFileHandle(
    name: string,
    options?: { create?: boolean }
  ): Promise<FileHandleLike>;
  getDirectoryHandle(
    name: string,
    options?: { create?: boolean }
  ): Promise<DirectoryHandleLike>;
}

type DirectoryPickerWindow = Window & {
  showDirectoryPicker?: (options?: {
    mode?: "read" | "readwrite";
  }) => Promise<DirectoryHandleLike>;
};

export class BrowserDeckRepository implements DeckRepository {
  async openDirectory(): Promise<DeckWorkspace> {
    const pickerWindow = window as DirectoryPickerWindow;

    if (!pickerWindow.showDirectoryPicker) {
      throw new Error(
        "Opening folders is not supported by this browser. Import a .pmaker archive instead."
      );
    }

    const directory = await pickerWindow.showDirectoryPicker({ mode: "readwrite" });
    const manifestHandle = await directory.getFileHandle(DECK_MANIFEST_FILENAME);
    const manifestFile = await manifestHandle.getFile();
    const manifest = parseDeckManifest(await manifestFile.text());

    return new BrowserDeckWorkspace(directory, manifest);
  }
}

class BrowserDeckWorkspace implements DeckWorkspace {
  private currentManifest: DeckManifest;

  constructor(
    private readonly root: DirectoryHandleLike,
    manifest: DeckManifest
  ) {
    this.currentManifest = manifest;
  }

  get manifest(): DeckManifest {
    return this.currentManifest;
  }

  async readSlide(slideId: string): Promise<string> {
    const slide = findSlide(this.currentManifest, slideId);
    if (!slide) {
      throw new Error(`Slide not found in the deck manifest: ${slideId}.`);
    }

    const handle = await getFileHandle(this.root, slide.file, false);
    return (await handle.getFile()).text();
  }

  async writeSlide(slideId: string, html: string): Promise<void> {
    const slide = findSlide(this.currentManifest, slideId);
    if (!slide) {
      throw new Error(`Slide not found in the deck manifest: ${slideId}.`);
    }

    const handle = await getFileHandle(this.root, slide.file, true);
    await writeTextFile(handle, html);
  }

  async saveManifest(manifest: DeckManifest): Promise<void> {
    validateDeckManifest(manifest);

    const handle = await this.root.getFileHandle(DECK_MANIFEST_FILENAME, {
      create: true
    });
    await writeTextFile(handle, JSON.stringify(manifest, null, 2) + "\n");
    this.currentManifest = manifest;
  }
}

async function getFileHandle(
  root: DirectoryHandleLike,
  relativePath: string,
  create: boolean
): Promise<FileHandleLike> {
  const segments = relativePath.split("/");
  const fileName = segments.pop();

  if (!fileName) {
    throw new Error(`Invalid file path: ${relativePath}.`);
  }

  let directory = root;

  for (const segment of segments) {
    directory = await directory.getDirectoryHandle(segment, { create });
  }

  return directory.getFileHandle(fileName, { create });
}

async function writeTextFile(handle: FileHandleLike, contents: string): Promise<void> {
  const writable = await handle.createWritable();

  try {
    await writable.write(contents);
    await writable.close();
  } catch (error) {
    await writable.abort?.();
    throw error;
  }
}
