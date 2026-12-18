import type { PmakerDocument } from "../model/pmaker-document";
import type { PmakerCodec } from "../ports/pmaker-codec";
import type {
  PmakerFileAccess,
  PmakerFileHandle
} from "../ports/pmaker-file-access";

export interface PmakerSaveDiagnostics {
  archiveSizeBytes: number;
  fileCount: number;
  encodeDurationMs: number;
  writeDurationMs: number;
}

export interface ExportedPmakerCopy {
  fileHandle: PmakerFileHandle;
  diagnostics: PmakerSaveDiagnostics;
}

/**
 * Save As / Export a copy. The picker is deliberately opened before encoding
 * so that the browser's transient user activation is still available.
 */
export async function exportPmakerCopy(
  fileAccess: PmakerFileAccess,
  codec: PmakerCodec,
  document: PmakerDocument,
  suggestedName: string
): Promise<ExportedPmakerCopy> {
  const fileHandle = await fileAccess.saveAs(suggestedName);
  const diagnostics = await encodeAndWrite(codec, fileHandle, document);

  return { fileHandle, diagnostics };
}

/** Overwrite the currently opened .pmaker document. */
export async function savePmakerDocument(
  codec: PmakerCodec,
  fileHandle: PmakerFileHandle,
  document: PmakerDocument
): Promise<PmakerSaveDiagnostics> {
  return encodeAndWrite(codec, fileHandle, document);
}

async function encodeAndWrite(
  codec: PmakerCodec,
  fileHandle: PmakerFileHandle,
  document: PmakerDocument
): Promise<PmakerSaveDiagnostics> {
  const encodeStarted = performance.now();
  // PmakerCodec.encode is intentionally synchronous today: the current ZIP
  // codec uses fflate's zipSync. Do not wrap it in a misleading await.
  const bytes = codec.encode(document);
  const encodeDurationMs = performance.now() - encodeStarted;

  const writeStarted = performance.now();
  await fileHandle.write(bytes);
  const writeDurationMs = performance.now() - writeStarted;

  return {
    archiveSizeBytes: bytes.byteLength,
    fileCount: document.files.length,
    encodeDurationMs,
    writeDurationMs
  };
}
