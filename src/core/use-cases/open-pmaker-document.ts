import type { PmakerDocument } from "../model/pmaker-document";
import type { PmakerCodec } from "../ports/pmaker-codec";
import type {
  PmakerFileAccess,
  PmakerFileHandle
} from "../ports/pmaker-file-access";

export interface OpenedPmakerDocument {
  document: PmakerDocument;
  fileHandle: PmakerFileHandle;
}

export async function openPmakerDocument(
  fileAccess: PmakerFileAccess,
  codec: PmakerCodec
): Promise<OpenedPmakerDocument> {
  const fileHandle = await fileAccess.open();
  const bytes = await fileHandle.read();
  const document = await codec.decode(bytes);

  return { document, fileHandle };
}
