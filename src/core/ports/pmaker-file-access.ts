export interface PmakerFileHandle {
  readonly name: string;
  read(): Promise<Uint8Array>;
  write(data: Uint8Array): Promise<void>;
}

export interface PmakerFileAccess {
  open(): Promise<PmakerFileHandle>;
  saveAs(suggestedName: string): Promise<PmakerFileHandle>;
}

export interface FileAccessSupport {
  supported: boolean;
  secureContext: boolean;
}
