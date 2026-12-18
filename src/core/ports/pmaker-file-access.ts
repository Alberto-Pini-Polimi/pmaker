export interface PmakerFileWriteDiagnostics {
  permissionDurationMs: number;
  openStreamDurationMs: number;
  writeDataDurationMs: number;
  commitDurationMs: number;
  totalDurationMs: number;
}

export interface PmakerFileHandle {
  readonly name: string;
  read(): Promise<Uint8Array>;
  write(data: Uint8Array): Promise<PmakerFileWriteDiagnostics>;
}

export interface PmakerFileAccess {
  open(): Promise<PmakerFileHandle>;
  saveAs(suggestedName: string): Promise<PmakerFileHandle>;
}

export interface FileAccessSupport {
  supported: boolean;
  secureContext: boolean;
}
