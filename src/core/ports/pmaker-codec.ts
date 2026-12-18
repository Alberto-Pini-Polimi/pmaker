import type { PmakerDocument } from "../model/pmaker-document";

export interface PmakerCodec {
  decode(bytes: Uint8Array): PmakerDocument;
  encode(document: PmakerDocument): Uint8Array;
}
