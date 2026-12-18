import type {
  FileAccessSupport,
  PmakerFileAccess,
  PmakerFileHandle,
  PmakerFileWriteDiagnostics
} from "../../core/ports/pmaker-file-access";

interface WritableFile {
  write(data: Uint8Array): Promise<void>;
  close(): Promise<void>;
  abort?(): Promise<void>;
}

interface NativeFileHandle {
  readonly name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<WritableFile>;
  queryPermission?(descriptor: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: "readwrite" }): Promise<PermissionState>;
}

interface PickerOptions {
  types: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
  excludeAcceptAllOption?: boolean;
  multiple?: boolean;
  suggestedName?: string;
}

type FilePickerWindow = Window & {
  showOpenFilePicker?: (options?: PickerOptions) => Promise<NativeFileHandle[]>;
  showSaveFilePicker?: (options?: PickerOptions) => Promise<NativeFileHandle>;
};

const PMAKER_FILE_TYPE = {
  description: "PMaker presentation",
  accept: {
    "application/zip": [".pmaker"]
  }
};

export function getFileAccessSupport(): FileAccessSupport {
  const pickerWindow = window as FilePickerWindow;
  const secureContext = window.isSecureContext;

  return {
    secureContext,
    supported:
      secureContext &&
      typeof pickerWindow.showOpenFilePicker === "function" &&
      typeof pickerWindow.showSaveFilePicker === "function"
  };
}

export class BrowserPmakerFileAccess implements PmakerFileAccess {
  async open(): Promise<PmakerFileHandle> {
    const pickerWindow = this.getPickerWindow();
    const [nativeHandle] = await pickerWindow.showOpenFilePicker!({
      types: [PMAKER_FILE_TYPE],
      excludeAcceptAllOption: true,
      multiple: false
    });

    if (!nativeHandle) {
      throw new Error("No PMaker file was selected.");
    }

    return wrapHandle(nativeHandle);
  }

  async saveAs(suggestedName: string): Promise<PmakerFileHandle> {
    const pickerWindow = this.getPickerWindow();
    const nativeHandle = await pickerWindow.showSaveFilePicker!({
      types: [PMAKER_FILE_TYPE],
      excludeAcceptAllOption: true,
      suggestedName: ensurePmakerExtension(suggestedName)
    });

    return wrapHandle(nativeHandle);
  }

  private getPickerWindow(): Required<
    Pick<FilePickerWindow, "showOpenFilePicker" | "showSaveFilePicker">
  > {
    const pickerWindow = window as FilePickerWindow;
    const support = getFileAccessSupport();

    if (!support.supported) {
      throw new Error(
        "PMaker requires a supported browser and a secure context (HTTPS or localhost)."
      );
    }

    return pickerWindow as Required<
      Pick<FilePickerWindow, "showOpenFilePicker" | "showSaveFilePicker">
    >;
  }
}

function wrapHandle(nativeHandle: NativeFileHandle): PmakerFileHandle {
  let writePermissionGranted = false;

  async function ensureWritePermission(): Promise<void> {
    if (writePermissionGranted) return;

    const descriptor = { mode: "readwrite" as const };
    let permission = await nativeHandle.queryPermission?.(descriptor);

    if (permission !== "granted") {
      permission = await nativeHandle.requestPermission?.(descriptor);
    }

    if (permission && permission !== "granted") {
      throw new Error("Write permission was not granted for this .pmaker file.");
    }

    // The browser handle retains its permission for this session. Avoid asking
    // the permission API on every Ctrl+S; the writable stream still enforces access.
    writePermissionGranted = true;
  }

  return {
    name: nativeHandle.name,

    async read(): Promise<Uint8Array> {
      const file = await nativeHandle.getFile();
      return new Uint8Array(await file.arrayBuffer());
    },

    async write(data: Uint8Array): Promise<PmakerFileWriteDiagnostics> {
      const totalStarted = performance.now();

      const permissionStarted = performance.now();
      await ensureWritePermission();
      const permissionDurationMs = performance.now() - permissionStarted;

      const openStarted = performance.now();
      const writable = await nativeHandle.createWritable();
      const openStreamDurationMs = performance.now() - openStarted;

      let writeDataDurationMs = 0;
      let commitDurationMs = 0;

      try {
        const writeStarted = performance.now();
        await writable.write(data);
        writeDataDurationMs = performance.now() - writeStarted;

        // File System Access typically commits the temporary file atomically
        // during close(). Measure this separately from writing the byte buffer.
        const commitStarted = performance.now();
        await writable.close();
        commitDurationMs = performance.now() - commitStarted;
      } catch (error) {
        await writable.abort?.();
        throw error;
      }

      return {
        permissionDurationMs,
        openStreamDurationMs,
        writeDataDurationMs,
        commitDurationMs,
        totalDurationMs: performance.now() - totalStarted
      };
    }
  };
}

function ensurePmakerExtension(name: string): string {
  return name.toLowerCase().endsWith(".pmaker") ? name : `${name}.pmaker`;
}
