import { FflateArchiveCodec } from "../adapters/archive/fflate-archive-codec";
import { BrowserPmakerFileAccess, getFileAccessSupport } from "../adapters/file-access/browser-pmaker-file-access";
import { createSlidePreviewSrcDoc } from "../adapters/preview/slide-preview-document";
import type { PmakerDocument } from "../core/model/pmaker-document";
import {
  countSlides,
  type SlideReference
} from "../core/model/deck-manifest";
import type { PmakerFileHandle } from "../core/ports/pmaker-file-access";
import { createEmptyPmakerDocument } from "../core/use-cases/create-empty-pmaker-document";
import { openPmakerDocument } from "../core/use-cases/open-pmaker-document";
import {
  exportPmakerCopy,
  savePmakerDocument
} from "../core/use-cases/save-pmaker-document";

interface DocumentSession {
  document: PmakerDocument;
  fileHandle?: PmakerFileHandle;
  fileName: string;
  dirty: boolean;
  selectedSlideId?: string;
}

export function mountApp(root: HTMLElement): void {
  const fileAccess = new BrowserPmakerFileAccess();
  const codec = new FflateArchiveCodec();
  const support = getFileAccessSupport();

  root.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#" aria-label="PMaker home">
          <span class="brand-mark">P</span>
          <span>pmaker</span>
          <span class="brand-version">rebuild</span>
        </a>

        <div class="sidebar-actions">
          <button class="button button-primary" id="new-presentation" type="button">
            <span aria-hidden="true">＋</span> New presentation
          </button>
          <button class="button button-secondary" id="open-presentation" type="button">
            <span aria-hidden="true">↗</span> Open .pmaker
          </button>
        </div>

        <div class="sidebar-label">PRESENTATION</div>
        <nav id="deck-navigation" class="deck-navigation" aria-label="Deck structure">
          <p class="muted small">No presentation opened</p>
        </nav>

        <div class="sidebar-footer">
          <span class="status-dot"></span>
          Local-first · No backend
        </div>
      </aside>

      <main class="main-panel">
        <header class="topbar">
          <div class="topbar-heading">
            <div class="eyebrow">PRESENTATION WORKSPACE</div>
            <h1 id="page-title">Start with a presentation</h1>
          </div>
          <div class="workspace-actions">
            <span class="topbar-status" id="document-status">No document</span>
            <button class="button button-secondary" id="export-copy" type="button" disabled>
              Export copy
            </button>
            <button class="button button-primary" id="save-document" type="button" disabled>
              Save <kbd>Ctrl S</kbd>
            </button>
          </div>
        </header>

        <div id="browser-warning" class="browser-warning" role="alert" hidden>
          <strong>Unsupported browser environment</strong>
          <span id="browser-warning-text"></span>
        </div>

        <div id="message" class="message" role="status" aria-live="polite" hidden></div>

        <section id="welcome-panel" class="welcome-panel">
          <div class="welcome-copy">
            <div class="eyebrow">THE NEW PMAKER</div>
            <h2>Presentations that stay editable.</h2>
            <p>
              A local-first slide editor built around portable .pmaker documents.
              Create a presentation or open an existing file.
            </p>
            <div class="welcome-actions">
              <button class="button button-primary button-large" id="welcome-new" type="button">
                New presentation
              </button>
              <button class="button button-secondary button-large" id="welcome-open" type="button">
                Open .pmaker
              </button>
            </div>
          </div>
          <div class="welcome-art" aria-hidden="true">
            <div class="art-window">
              <div class="art-window-bar"><i></i><i></i><i></i></div>
              <div class="art-slide">
                <span class="art-kicker">01 / INTRODUCTION</span>
                <span class="art-title"></span>
                <span class="art-title short"></span>
                <span class="art-lines"></span>
                <span class="art-visual"></span>
              </div>
            </div>
          </div>
          <div class="welcome-footnote">
            <span>Single-file project</span><span>·</span><span>HTML-native</span><span>·</span><span>Static hosting ready</span>
          </div>
        </section>

        <section id="editor-workspace" class="editor-workspace" hidden>
          <div class="editor-toolbar">
            <div class="editor-document-info">
              <span class="eyebrow">EDITING SLIDE</span>
              <strong id="active-slide-title">No slide selected</strong>
              <span id="active-slide-path" class="file-path">Select a slide from the sidebar.</span>
            </div>
            <div class="editor-toolbar-actions">
              <span id="source-line-count" class="editor-meta">0 lines</span>
              <button class="button button-secondary button-compact" id="refresh-preview" type="button" disabled>
                Refresh preview
              </button>
            </div>
          </div>

          <div class="editor-split">
            <section class="editor-panel" aria-label="HTML source editor">
              <div class="panel-heading">
                <div class="panel-heading-title">
                  <span class="panel-dot panel-dot-html"></span>
                  <strong>HTML source</strong>
                </div>
                <span class="panel-heading-meta">Editable · UTF-8</span>
              </div>
              <div class="editor-wrap">
                <pre id="editor-gutter" class="editor-gutter" aria-hidden="true">1</pre>
                <textarea
                  id="html-editor"
                  class="html-editor"
                  aria-label="Slide HTML source"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  wrap="off"
                  disabled
                ></textarea>
              </div>
              <div class="editor-statusbar">
                <span>HTML</span>
                <span id="cursor-position">Ln 1, Col 1</span>
                <span>Spaces: 2</span>
              </div>
            </section>

            <section class="preview-panel" aria-label="Live slide preview">
              <div class="panel-heading">
                <div class="panel-heading-title">
                  <span class="panel-dot panel-dot-preview"></span>
                  <strong>Live preview</strong>
                </div>
                <span class="preview-live-indicator"><i></i> LIVE</span>
              </div>
              <div class="preview-content">
                <div class="preview-stage" id="preview-stage">
                  <iframe
                    id="slide-preview"
                    title="Slide preview"
                    sandbox="allow-scripts"
                    referrerpolicy="no-referrer"
                  ></iframe>
                </div>
                <div class="preview-caption">
                  <span>1280 × 720</span>
                  <span id="preview-status">Waiting for a slide</span>
                </div>
              </div>
            </section>
          </div>

          <div class="editor-hint">
            <span><kbd>Tab</kbd> inserts indentation</span>
            <span><kbd>Ctrl</kbd> + <kbd>S</kbd> saves the .pmaker document</span>
            <span>Changes remain in memory until you save</span>
          </div>
        </section>

        <footer class="main-footer">
          <span>PMaker rebuild · HTML-native editing</span>
          <span>Preview runs in an isolated frame</span>
        </footer>
      </main>
    </div>
  `;

  const newButton = requireElement<HTMLButtonElement>(root, "#new-presentation");
  const welcomeNewButton = requireElement<HTMLButtonElement>(root, "#welcome-new");
  const openButton = requireElement<HTMLButtonElement>(root, "#open-presentation");
  const welcomeOpenButton = requireElement<HTMLButtonElement>(root, "#welcome-open");
  const saveButton = requireElement<HTMLButtonElement>(root, "#save-document");
  const exportButton = requireElement<HTMLButtonElement>(root, "#export-copy");
  const refreshPreviewButton = requireElement<HTMLButtonElement>(root, "#refresh-preview");
  const welcomePanel = requireElement<HTMLElement>(root, "#welcome-panel");
  const editorWorkspace = requireElement<HTMLElement>(root, "#editor-workspace");
  const pageTitle = requireElement<HTMLElement>(root, "#page-title");
  const documentStatus = requireElement<HTMLElement>(root, "#document-status");
  const browserWarning = requireElement<HTMLElement>(root, "#browser-warning");
  const browserWarningText = requireElement<HTMLElement>(root, "#browser-warning-text");
  const message = requireElement<HTMLElement>(root, "#message");
  const navigation = requireElement<HTMLElement>(root, "#deck-navigation");
  const activeSlideTitle = requireElement<HTMLElement>(root, "#active-slide-title");
  const activeSlidePath = requireElement<HTMLElement>(root, "#active-slide-path");
  const editor = requireElement<HTMLTextAreaElement>(root, "#html-editor");
  const editorGutter = requireElement<HTMLElement>(root, "#editor-gutter");
  const lineCount = requireElement<HTMLElement>(root, "#source-line-count");
  const cursorPosition = requireElement<HTMLElement>(root, "#cursor-position");
  const previewFrame = requireElement<HTMLIFrameElement>(root, "#slide-preview");
  const previewStage = requireElement<HTMLElement>(root, "#preview-stage");
  const previewStatus = requireElement<HTMLElement>(root, "#preview-status");

  let session: DocumentSession | undefined;
  let previewTimer: number | undefined;

  if (!support.supported) {
    browserWarning.hidden = false;
    newButton.disabled = true;
    welcomeNewButton.disabled = true;
    openButton.disabled = true;
    welcomeOpenButton.disabled = true;
    browserWarningText.textContent = support.secureContext
      ? "This browser does not provide both required file picker APIs. Use a recent Chromium-based browser such as Chrome or Edge."
      : "PMaker is not running in a secure context. Open it through HTTPS or localhost.";
  }

  const resizeObserver = new ResizeObserver(updatePreviewScale);
  resizeObserver.observe(previewStage);
  window.addEventListener("resize", updatePreviewScale);

  const createNew = (): void => {
    if (!support.supported || !confirmDiscard()) return;

    const document = createEmptyPmakerDocument();
    session = {
      document,
      fileName: "Untitled presentation.pmaker",
      dirty: true
    };
    displayDocument();
    setMessage("New presentation created. Edit the HTML and save when ready.", "success");
  };

  const openDocument = async (): Promise<void> => {
    if (!support.supported) return;

    setBusy(true);
    clearMessage();

    try {
      const opened = await openPmakerDocument(fileAccess, codec);
      if (!confirmDiscard()) return;

      session = {
        document: opened.document,
        fileHandle: opened.fileHandle,
        fileName: opened.fileHandle.name,
        dirty: false
      };
      displayDocument();
      setMessage(`Opened ${opened.fileHandle.name}. Select a slide to edit its HTML.`, "success");
    } catch (error) {
      if (!isAbortError(error)) showError(error);
    } finally {
      setBusy(false);
    }
  };

  const saveDocument = async (): Promise<void> => {
    if (!session || !support.supported) return;

    setBusy(true);
    clearMessage();

    try {
      if (!session.fileHandle) {
        const handle = await exportPmakerCopy(
          fileAccess,
          codec,
          session.document,
          session.fileName
        );
        session.fileHandle = handle;
        session.fileName = handle.name;
      } else {
        await savePmakerDocument(codec, session.fileHandle, session.document);
      }

      session.dirty = false;
      documentStatus.textContent = "Saved";
      setMessage(`Saved ${session.fileName}.`, "success");
    } catch (error) {
      if (!isAbortError(error)) showError(error);
    } finally {
      setBusy(false);
    }
  };

  const exportCopy = async (): Promise<void> => {
    if (!session || !support.supported) return;

    setBusy(true);
    clearMessage();

    try {
      const handle = await exportPmakerCopy(
        fileAccess,
        codec,
        session.document,
        session.fileName.replace(/\.pmaker$/i, " copy.pmaker")
      );
      setMessage(
        `Exported a copy to ${handle.name}. The current document remains ${session.fileName}.`,
        "success"
      );
    } catch (error) {
      if (!isAbortError(error)) showError(error);
    } finally {
      setBusy(false);
    }
  };

  function confirmDiscard(): boolean {
    if (!session?.dirty) return true;
    return window.confirm("This presentation has unsaved changes. Discard them?");
  }

  function displayDocument(): void {
    if (!session) return;

    const manifest = session.document.manifest;
    welcomePanel.hidden = true;
    editorWorkspace.hidden = false;

    const totalSlides = countSlides(manifest);
    pageTitle.textContent = manifest.title;
    documentStatus.textContent = session.dirty ? "Unsaved changes" : "Saved";
    saveButton.disabled = false;
    exportButton.disabled = false;
    refreshPreviewButton.disabled = true;
    navigation.replaceChildren();

    for (const chapter of manifest.chapters) {
      const navGroup = document.createElement("section");
      navGroup.className = "nav-group";

      const chapterHeading = document.createElement("div");
      chapterHeading.className = "nav-group-title";
      chapterHeading.textContent = chapter.title;
      navGroup.append(chapterHeading);

      const slideList = document.createElement("div");
      slideList.className = "slide-list";

      for (const slide of chapter.slides) {
        slideList.append(createSlideButton(slide, () => selectSlide(slide)));
      }

      navGroup.append(slideList);
      navigation.append(navGroup);
    }

    if (totalSlides === 0) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "This presentation has no slides yet.";
      navigation.append(empty);
      session.selectedSlideId = undefined;
      editor.value = "";
      editor.disabled = true;
      updateEditorMetadata();
      previewFrame.srcdoc = "";
      previewStatus.textContent = "No slide selected";
      return;
    }

    const firstSlide = manifest.chapters.flatMap((chapter) => chapter.slides)[0];
    if (firstSlide) selectSlide(firstSlide);
  }

  function selectSlide(slide: SlideReference): void {
    if (!session) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) {
      showError(new Error(`The document is missing slide source: ${slide.file}.`));
      return;
    }

    session.selectedSlideId = slide.id;
    editor.value = new TextDecoder().decode(file.data);
    editor.scrollTop = 0;
    editorGutter.style.transform = "translateY(0)";
    editor.disabled = false;
    refreshPreviewButton.disabled = false;
    activeSlideTitle.textContent = slide.title ?? fileName(slide.file);
    activeSlidePath.textContent = slide.file;

    for (const active of root.querySelectorAll(".slide-nav-item.is-active")) {
      active.classList.remove("is-active");
    }

    const selectedButton = Array.from(
      root.querySelectorAll<HTMLButtonElement>(".slide-nav-item")
    ).find((button) => button.dataset.slideId === slide.id);
    selectedButton?.classList.add("is-active");

    updateEditorMetadata();
    renderPreview();
    editor.focus();
    editor.setSelectionRange(0, 0);
    updateCursorPosition();
  }

  function createSlideButton(
    slide: SlideReference,
    onSelect: () => void
  ): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slide-nav-item";
    button.dataset.slideId = slide.id;

    const marker = document.createElement("span");
    marker.className = "slide-marker";
    marker.textContent = "HTML";

    const label = document.createElement("span");
    label.className = "slide-nav-label";
    label.textContent = slide.title ?? fileName(slide.file);

    button.append(marker, label);
    button.addEventListener("click", onSelect);
    return button;
  }

  function updateSource(): void {
    if (!session?.selectedSlideId) return;

    const slide = session.document.manifest.chapters
      .flatMap((chapter) => chapter.slides)
      .find((candidate) => candidate.id === session?.selectedSlideId);
    if (!slide) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) return;

    file.data = new TextEncoder().encode(editor.value);
    session.dirty = true;
    documentStatus.textContent = "Unsaved changes";
    updateEditorMetadata();
    schedulePreview();
  }

  function updateEditorMetadata(): void {
    const lineTotal = Math.max(1, editor.value.split("\n").length);
    lineCount.textContent = `${lineTotal.toLocaleString()} lines`;
    editorGutter.textContent = Array.from(
      { length: lineTotal },
      (_, index) => String(index + 1)
    ).join("\n");
  }

  function updateCursorPosition(): void {
    const beforeCursor = editor.value.slice(0, editor.selectionStart);
    const lines = beforeCursor.split("\n");
    cursorPosition.textContent = `Ln ${lines.length}, Col ${(lines.at(-1)?.length ?? 0) + 1}`;
  }

  function schedulePreview(): void {
    if (previewTimer !== undefined) window.clearTimeout(previewTimer);
    previewStatus.textContent = "Updating…";
    previewTimer = window.setTimeout(renderPreview, 280);
  }

  function renderPreview(): void {
    if (!session?.selectedSlideId) {
      previewFrame.srcdoc = "";
      previewStatus.textContent = "No slide selected";
      return;
    }

    const slide = session.document.manifest.chapters
      .flatMap((chapter) => chapter.slides)
      .find((candidate) => candidate.id === session?.selectedSlideId);

    if (!slide) return;

    previewFrame.srcdoc = createSlidePreviewSrcDoc(
      session.document,
      slide.file,
      editor.value
    );
    previewStatus.textContent = "Preview updated";
    updatePreviewScale();
  }

  function updatePreviewScale(): void {
    const scale = previewStage.clientWidth / 1280;
    if (!Number.isFinite(scale) || scale <= 0) return;

    previewFrame.style.transform = `scale(${scale})`;
    previewFrame.style.width = "1280px";
    previewFrame.style.height = "720px";
  }

  function setBusy(busy: boolean): void {
    newButton.disabled = busy || !support.supported;
    welcomeNewButton.disabled = busy || !support.supported;
    openButton.disabled = busy || !support.supported;
    welcomeOpenButton.disabled = busy || !support.supported;
    saveButton.disabled = busy || !session || !support.supported;
    exportButton.disabled = busy || !session || !support.supported;
    refreshPreviewButton.disabled = busy || !session?.selectedSlideId;
    if (busy) documentStatus.textContent = "Working…";
    else if (session) documentStatus.textContent = session.dirty ? "Unsaved changes" : "Saved";
  }

  function clearMessage(): void {
    message.hidden = true;
    message.textContent = "";
    message.className = "message";
  }

  function setMessage(text: string, kind: "success" | "error"): void {
    message.textContent = text;
    message.className = `message message-${kind}`;
    message.hidden = false;
  }

  function showError(error: unknown): void {
    const description = error instanceof Error ? error.message : String(error);
    setMessage(description, "error");
  }

  newButton.addEventListener("click", createNew);
  welcomeNewButton.addEventListener("click", createNew);
  openButton.addEventListener("click", () => void openDocument());
  welcomeOpenButton.addEventListener("click", () => void openDocument());
  saveButton.addEventListener("click", () => void saveDocument());
  exportButton.addEventListener("click", () => void exportCopy());
  refreshPreviewButton.addEventListener("click", renderPreview);

  editor.addEventListener("input", updateSource);
  editor.addEventListener("click", updateCursorPosition);
  editor.addEventListener("keyup", updateCursorPosition);
  editor.addEventListener("scroll", () => {
    editorGutter.style.transform = `translateY(-${editor.scrollTop}px)`;
  });

  editor.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key !== "Tab") return;

    event.preventDefault();

    const start = editor.selectionStart;
    const end = editor.selectionEnd;

    if (event.shiftKey) {
      const lineStart = editor.value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const prefix = editor.value.slice(lineStart, lineStart + 2);
      if (prefix === "  ") {
        editor.setRangeText("", lineStart, lineStart + 2, "preserve");
        editor.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return;
    }

    editor.setRangeText("  ", start, end, "end");
    editor.dispatchEvent(new Event("input", { bubbles: true }));
  });

  window.addEventListener("keydown", (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      void saveDocument();
    }
  });

  window.addEventListener("beforeunload", (event: BeforeUnloadEvent) => {
    if (!session?.dirty) return;
    event.preventDefault();
    event.returnValue = "";
  });
}

function requireElement<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing application element: ${selector}.`);
  return element;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function fileName(path: string): string {
  return path.split("/").at(-1) ?? path;
}
