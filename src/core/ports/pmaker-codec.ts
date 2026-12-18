import type { PmakerDocument } from "../model/pmaker-document";

export interface PmakerCodec {
  decode(bytes: Uint8Array): Promise<PmakerDocument>;
  encode(document: PmakerDocument): Promise<Uint8Array>;
}
