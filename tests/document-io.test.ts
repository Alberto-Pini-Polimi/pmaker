import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { FflateArchiveCodec } from "../src/adapters/archive/fflate-archive-codec";
import { DeckFormatError, parseDeckManifest } from "../src/core/model/deck-manifest";
import { createEmptyPmakerDocument } from "../src/core/use-cases/create-empty-pmaker-document";
import { openPmakerDocument } from "../src/core/use-cases/open-pmaker-document";
import { exportPmakerCopy, savePmakerDocument } from "../src/core/use-cases/save-pmaker-document";
import type { PmakerFileAccess, PmakerFileHandle } from "../src/core/ports/pmaker-file-access";

const codec = new FflateArchiveCodec();

class MemoryHandle implements PmakerFileHandle {
  constructor(public readonly name: string, public bytes = new Uint8Array()) {}
  async read(): Promise<Uint8Array> {
    return this.bytes;
  }
  async write(data: Uint8Array) {
    this.bytes = data.slice();
    return { permissionDurationMs: 0, openStreamDurationMs: 0, writeDataDurationMs: 0, commitDurationMs: 0, totalDurationMs: 0 };
  }
}

class MemoryFileAccess implements PmakerFileAccess {
  saved: MemoryHandle[] = [];
  constructor(private readonly toOpen?: MemoryHandle) {}
  async open() {
    if (!this.toOpen) throw new Error("nothing to open");
    return this.toOpen;
  }
  async saveAs(name: string) {
    const handle = new MemoryHandle(name);
    this.saved.push(handle);
    return handle;
  }
}

describe(".pmaker open and save", () => {
  it("round-trips a new document through the ZIP codec", () => {
    const document = createEmptyPmakerDocument("Trimestre", { ...defaultLabels(), language: "fr" });
    const decoded = codec.decode(codec.encode(document));
    expect(decoded.manifest).toEqual(document.manifest);
    expect(decoded.manifest.language).toBe("fr");
    expect(decoded.files.map((file) => file.path).sort()).toEqual(document.files.map((file) => file.path).sort());
  });

  it("saves to the opened handle and exports copies to a new one", async () => {
    const document = createEmptyPmakerDocument("Deck");
    const original = new MemoryHandle("deck.pmaker", codec.encode(document));
    const access = new MemoryFileAccess(original);

    const opened = await openPmakerDocument(access, codec);
    expect(opened.fileHandle).toBe(original);
    opened.document.manifest.title = "Deck v2";

    const diagnostics = await savePmakerDocument(codec, opened.fileHandle, opened.document);
    expect(diagnostics.archiveSizeBytes).toBe(original.bytes.byteLength);
    expect(codec.decode(original.bytes).manifest.title).toBe("Deck v2");

    const copy = await exportPmakerCopy(access, codec, opened.document, "Deck copy.pmaker");
    expect(copy.fileHandle.name).toBe("Deck copy.pmaker");
    expect(codec.decode(access.saved[0]!.bytes).manifest.title).toBe("Deck v2");
  });

  it("rejects archives that are not PMaker presentations", () => {
    expect(() => codec.decode(strToU8("not a zip"))).toThrow(DeckFormatError);
    expect(() => codec.decode(zipSync({ "readme.txt": strToU8("hi") }))).toThrow(/deck\.json/);
    expect(() => codec.decode(zipSync({ "deck.json": strToU8("{oops") }))).toThrow(/not valid JSON/);
  });

  it("rejects a manifest pointing to a missing slide or an unsafe path", () => {
    const document = createEmptyPmakerDocument("Deck");
    const manifest = JSON.stringify(document.manifest);
    expect(() => codec.decode(zipSync({ "deck.json": strToU8(manifest) }))).toThrow();

    const unsafe = JSON.parse(manifest);
    unsafe.chapters[0].slides[0].file = "../evil.html";
    expect(() => parseDeckManifest(JSON.stringify(unsafe))).toThrow(/safe relative path/);
  });

  it("validates the presentation language", () => {
    const manifest = createEmptyPmakerDocument("Deck").manifest;
    expect(parseDeckManifest(JSON.stringify({ ...manifest, language: "it" })).language).toBe("it");
    expect(parseDeckManifest(JSON.stringify({ ...manifest, language: "pt-BR" })).language).toBe("pt-BR");
    expect(() => parseDeckManifest(JSON.stringify({ ...manifest, language: "<script>" }))).toThrow(DeckFormatError);
  });

  it("opens large presentations without a size limit", () => {
    const document = createEmptyPmakerDocument("Big");
    document.files.push({ path: "assets/video.mp4", data: new Uint8Array(300 * 1024 * 1024) });
    const decoded = codec.decode(codec.encode(document));
    expect(decoded.files.find((file) => file.path === "assets/video.mp4")?.data.byteLength).toBe(300 * 1024 * 1024);
  }, 60_000);
});

function defaultLabels() {
  return {
    language: "en",
    chapterTitle: "Chapter 1",
    slideTitle: "Title slide",
    eyebrow: "01",
    heading: "Hello",
    body: "Body"
  };
}
