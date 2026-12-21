interface HtmlSaveWindow extends Window {
  showSaveFilePicker?: (options: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<{
    name: string;
    createWritable(): Promise<{ write(data: Blob): Promise<void>; close(): Promise<void> }>;
  }>;
}

/**
 * Writes an exported HTML file where the person chooses. Falls back to a
 * regular download when the save picker is not available.
 * Returns the file name, or undefined if the person cancelled.
 */
export async function saveHtmlFile(blob: Blob, suggestedName: string): Promise<string | undefined> {
  const pickerWindow = window as HtmlSaveWindow;
  if (typeof pickerWindow.showSaveFilePicker === "function") {
    const handle = await pickerWindow.showSaveFilePicker({
      suggestedName,
      types: [{ description: "HTML", accept: { "text/html": [".html"] } }]
    });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return handle.name;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = suggestedName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return suggestedName;
}
