import type { PmakerDocument } from "../model/pmaker-document";
import type { PmakerCodec } from "../ports/pmaker-codec";
import type {
  PmakerFileAccess,
  PmakerFileHandle
} from "../ports/pmaker-file-access";

/**
 * Save As / Export a copy. The picker is deliberately opened before encoding
 * so that the browser's transient user activation is still available.
 */
export async function exportPmakerCopy(
  fileAccess: PmakerFileAccess,
  codec: PmakerCodec,
  document: PmakerDocument,
  suggestedName: string
): Promise<PmakerFileHandle> {
  const fileHandle = await fileAccess.saveAs(suggestedName);
  const bytes = await codec.encode(document);
  await fileHandle.write(bytes);

  return fileHandle;
}

/** Overwrite the currently opened .pmaker document. */
export async function savePmakerDocument(
  codec: PmakerCodec,
  fileHandle: PmakerFileHandle,
  document: PmakerDocument
): Promise<void> {
  const bytes = await codec.encode(document);
  await fileHandle.write(bytes);
}
