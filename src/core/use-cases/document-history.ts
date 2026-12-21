import type { DeckManifest } from "../model/deck-manifest";
import type { PmakerDocument, PmakerFile } from "../model/pmaker-document";

/**
 * A frozen state of the document. File bytes are shared between snapshots:
 * the editor always replaces a file's `data` array instead of mutating it.
 */
export interface DocumentSnapshot {
  manifestJson: string;
  files: ReadonlyArray<Readonly<PmakerFile>>;
  selectedSlideId?: string;
}

export function takeDocumentSnapshot(document: PmakerDocument, selectedSlideId?: string): DocumentSnapshot {
  return {
    manifestJson: JSON.stringify(document.manifest),
    files: document.files.map((file) => ({ path: file.path, data: file.data })),
    selectedSlideId
  };
}

export function restoreDocumentSnapshot(snapshot: DocumentSnapshot): PmakerDocument {
  return {
    manifest: JSON.parse(snapshot.manifestJson) as DeckManifest,
    files: snapshot.files.map((file) => ({ path: file.path, data: file.data }))
  };
}

export interface DocumentHistoryOptions {
  /** Maximum number of undo steps kept in memory. */
  limit?: number;
  /** Changes with the same key closer than this are merged into one step. */
  coalesceMs?: number;
  now?: () => number;
}

/**
 * Undo / redo stack of document snapshots. `record` is called after each
 * change with the new state; consecutive changes of the same kind (typing in
 * one slide, dragging a slider) are merged into a single step.
 */
export class DocumentHistory {
  private undoStack: DocumentSnapshot[] = [];
  private redoStack: DocumentSnapshot[] = [];
  private current: DocumentSnapshot | undefined;
  private lastKey: string | undefined;
  private lastTime = 0;
  private readonly limit: number;
  private readonly coalesceMs: number;
  private readonly now: () => number;

  constructor(options: DocumentHistoryOptions = {}) {
    this.limit = options.limit ?? 100;
    this.coalesceMs = options.coalesceMs ?? 1200;
    this.now = options.now ?? (() => Date.now());
  }

  reset(snapshot: DocumentSnapshot): void {
    this.undoStack = [];
    this.redoStack = [];
    this.current = snapshot;
    this.lastKey = undefined;
  }

  record(snapshot: DocumentSnapshot, coalesceKey?: string): void {
    const time = this.now();
    const merge = coalesceKey !== undefined &&
      coalesceKey === this.lastKey &&
      time - this.lastTime <= this.coalesceMs &&
      this.redoStack.length === 0;

    if (!merge && this.current) {
      this.undoStack.push(this.current);
      if (this.undoStack.length > this.limit) this.undoStack.shift();
    }
    this.redoStack = [];
    this.current = snapshot;
    this.lastKey = coalesceKey;
    this.lastTime = time;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /** Returns the state to restore, or undefined when there is nothing to undo. */
  undo(currentSelection?: string): DocumentSnapshot | undefined {
    const previous = this.undoStack.pop();
    if (!previous || !this.current) return undefined;
    this.redoStack.push({ ...this.current, selectedSlideId: currentSelection ?? this.current.selectedSlideId });
    this.current = previous;
    this.lastKey = undefined;
    return previous;
  }

  redo(currentSelection?: string): DocumentSnapshot | undefined {
    const next = this.redoStack.pop();
    if (!next || !this.current) return undefined;
    this.undoStack.push({ ...this.current, selectedSlideId: currentSelection ?? this.current.selectedSlideId });
    this.current = next;
    this.lastKey = undefined;
    return next;
  }
}
