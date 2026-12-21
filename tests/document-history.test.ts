import { describe, expect, it } from "vitest";
import { createEmptyPmakerDocument } from "../src/core/use-cases/create-empty-pmaker-document";
import {
  DocumentHistory,
  restoreDocumentSnapshot,
  takeDocumentSnapshot
} from "../src/core/use-cases/document-history";

describe("undo / redo history", () => {
  it("undoes and redoes document changes", () => {
    let clock = 0;
    const history = new DocumentHistory({ now: () => clock });
    const document = createEmptyPmakerDocument("A");
    history.reset(takeDocumentSnapshot(document));

    document.manifest.title = "B";
    clock += 5000;
    history.record(takeDocumentSnapshot(document));
    document.manifest.title = "C";
    clock += 5000;
    history.record(takeDocumentSnapshot(document));

    expect(restoreDocumentSnapshot(history.undo()!).manifest.title).toBe("B");
    expect(restoreDocumentSnapshot(history.undo()!).manifest.title).toBe("A");
    expect(history.canUndo).toBe(false);
    expect(restoreDocumentSnapshot(history.redo()!).manifest.title).toBe("B");
    expect(history.canRedo).toBe(true);
  });

  it("merges quick changes of the same kind into one step", () => {
    let clock = 0;
    const history = new DocumentHistory({ now: () => clock });
    const document = createEmptyPmakerDocument("A");
    history.reset(takeDocumentSnapshot(document));
    for (const title of ["Ab", "Abc", "Abcd"]) {
      document.manifest.title = title;
      clock += 200;
      history.record(takeDocumentSnapshot(document), "typing");
    }
    expect(restoreDocumentSnapshot(history.undo()!).manifest.title).toBe("A");
    expect(history.canUndo).toBe(false);
  });

  it("keeps file bytes of earlier states", () => {
    const history = new DocumentHistory();
    const document = createEmptyPmakerDocument("A");
    const slide = document.files.find((file) => file.path.endsWith(".html"))!;
    const before = slide.data;
    history.reset(takeDocumentSnapshot(document));
    slide.data = new TextEncoder().encode("<p>new</p>");
    history.record(takeDocumentSnapshot(document));

    const restored = restoreDocumentSnapshot(history.undo()!);
    expect(restored.files.find((file) => file.path === slide.path)!.data).toBe(before);
  });

  it("forgets the redo branch after a new change", () => {
    const history = new DocumentHistory({ coalesceMs: 0 });
    const document = createEmptyPmakerDocument("A");
    history.reset(takeDocumentSnapshot(document));
    document.manifest.title = "B";
    history.record(takeDocumentSnapshot(document));
    history.undo();
    document.manifest.title = "C";
    history.record(takeDocumentSnapshot(document));
    expect(history.canRedo).toBe(false);
  });
});
