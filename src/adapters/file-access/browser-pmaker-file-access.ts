import type {
  FileAccessSupport,
  PmakerFileAccess,
  PmakerFileHandle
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
  return {
    name: nativeHandle.name,

    async read(): Promise<Uint8Array> {
      const file = await nativeHandle.getFile();
      return new Uint8Array(await file.arrayBuffer());
    },

    async write(data: Uint8Array): Promise<void> {
      const permission = await nativeHandle.requestPermission?.({ mode: "readwrite" });
      if (permission && permission !== "granted") {
        throw new Error("Write permission was not granted for this .pmaker file.");
      }

      const writable = await nativeHandle.createWritable();

      try {
        await writable.write(data);
        await writable.close();
      } catch (error) {
        await writable.abort?.();
        throw error;
      }
    }
  };
}

function ensurePmakerExtension(name: string): string {
  return name.toLowerCase().endsWith(".pmaker") ? name : `${name}.pmaker`;
}
