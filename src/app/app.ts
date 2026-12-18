import { FflateArchiveCodec } from "../adapters/archive/fflate-archive-codec";
import { BrowserPmakerFileAccess, getFileAccessSupport } from "../adapters/file-access/browser-pmaker-file-access";
import { createSlidePreviewSrcDoc } from "../adapters/preview/slide-preview-document";
import type { PmakerDocument } from "../core/model/pmaker-document";
import {
  type DeckManifest,
  type SlideReference
} from "../core/model/deck-manifest";
import type { PmakerFileHandle } from "../core/ports/pmaker-file-access";
import {
  assignChapterPresenter,
  assignSlidePresenter,
  createChapter,
  createSlide,
  deleteEmptyChapter,
  deleteSlide,
  duplicateSlide,
  moveSlide,
  renameChapter,
  renameSlide,
  reorderChapter
} from "../core/use-cases/deck-structure";
import { createEmptyPmakerDocument } from "../core/use-cases/create-empty-pmaker-document";
import { openPmakerDocument } from "../core/use-cases/open-pmaker-document";
import {
  exportPmakerCopy,
  savePmakerDocument
} from "../core/use-cases/save-pmaker-document";
import { renderDeckExplorer } from "../features/deck-explorer/deck-explorer";
import { openPresenterManager } from "../features/presenters/presenter-dialog";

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
      <header class="studio-header">
        <a class="brand" href="#" aria-label="PMaker home">
          <span class="brand-mark">P</span>
          <span class="brand-name">pmaker</span>
        </a>
        <span class="header-divider"></span>
        <button id="deck-title-display" class="deck-title-display" type="button" disabled>
          Untitled presentation <span class="edit-pencil" aria-hidden="true">⌁</span>
        </button>
        <input id="deck-title-input" class="deck-title-input" type="text" maxlength="120" hidden>
        <span class="header-spacer"></span>
        <span id="document-status" class="document-status">No document</span>
        <button class="header-button" id="new-presentation" type="button">New</button>
        <button class="header-button" id="open-presentation" type="button">Open</button>
        <button class="header-button" id="export-copy" type="button" disabled>Export copy</button>
        <button class="header-button header-button-primary" id="save-document" type="button" disabled>Save <kbd>Ctrl S</kbd></button>
      </header>

      <div id="browser-warning" class="browser-warning" role="alert" hidden>
        <strong>Unsupported browser environment</strong>
        <span id="browser-warning-text"></span>
      </div>

      <div id="message" class="message" role="status" aria-live="polite" hidden></div>

      <section id="welcome-panel" class="welcome-panel">
        <div class="welcome-card">
          <div class="welcome-mark">P</div>
          <div class="eyebrow">PMaker STUDIO</div>
          <h1>Make ideas<br>presentable.</h1>
          <p>Work directly with editable HTML slides, grouped into chapters and kept together in one portable document.</p>
          <div class="welcome-actions">
            <button class="button button-primary button-large" id="welcome-new" type="button">＋ New presentation</button>
            <button class="button button-secondary button-large" id="welcome-open" type="button">Open .pmaker</button>
          </div>
          <div class="welcome-caption">LOCAL-FIRST · HTML-NATIVE · NO BACKEND</div>
        </div>
      </section>

      <div id="workspace" class="workspace" hidden>
        <aside class="studio-sidebar">
          <div id="deck-explorer" class="deck-explorer" aria-label="Deck structure"></div>
        </aside>

        <main class="studio-main">
          <div class="editor-toolbar">
            <div class="active-slide-info">
              <span class="eyebrow">EDITING SLIDE</span>
              <input id="active-slide-title" class="active-slide-title" type="text" value="Select a slide" disabled aria-label="Slide title">
              <span id="active-slide-path" class="active-slide-path"> </span>
            </div>
            <div class="editor-toolbar-right">
              <span id="source-line-count" class="editor-meta">0 lines</span>
              <button class="icon-toolbar-button" id="refresh-preview" type="button" title="Refresh preview" aria-label="Refresh preview">↻</button>
            </div>
          </div>

          <div class="editor-split">
            <section class="editor-panel" aria-label="HTML source editor">
              <div class="panel-heading">
                <div class="panel-heading-title">
                  <span class="panel-dot panel-dot-html"></span>
                  <strong>HTML</strong>
                </div>
                <span class="panel-heading-meta">Source</span>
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
                  <strong>Preview</strong>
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
            <span><kbd>Tab</kbd> indent</span>
            <span><kbd>Ctrl</kbd> + <kbd>S</kbd> save</span>
            <span>Changes are kept in memory until saved</span>
          </div>
        </main>
      </div>
    </div>
  `;

  const newButton = requireElement<HTMLButtonElement>(root, "#new-presentation");
  const welcomeNewButton = requireElement<HTMLButtonElement>(root, "#welcome-new");
  const openButton = requireElement<HTMLButtonElement>(root, "#open-presentation");
  const welcomeOpenButton = requireElement<HTMLButtonElement>(root, "#welcome-open");
  const saveButton = requireElement<HTMLButtonElement>(root, "#save-document");
  const exportButton = requireElement<HTMLButtonElement>(root, "#export-copy");
  const titleDisplay = requireElement<HTMLButtonElement>(root, "#deck-title-display");
  const titleInput = requireElement<HTMLInputElement>(root, "#deck-title-input");
  const welcomePanel = requireElement<HTMLElement>(root, "#welcome-panel");
  const workspace = requireElement<HTMLElement>(root, "#workspace");
  const documentStatus = requireElement<HTMLElement>(root, "#document-status");
  const browserWarning = requireElement<HTMLElement>(root, "#browser-warning");
  const browserWarningText = requireElement<HTMLElement>(root, "#browser-warning-text");
  const message = requireElement<HTMLElement>(root, "#message");
  const explorer = requireElement<HTMLElement>(root, "#deck-explorer");
  const activeSlideTitle = requireElement<HTMLInputElement>(root, "#active-slide-title");
  const activeSlidePath = requireElement<HTMLElement>(root, "#active-slide-path");
  const editor = requireElement<HTMLTextAreaElement>(root, "#html-editor");
  const editorGutter = requireElement<HTMLElement>(root, "#editor-gutter");
  const lineCount = requireElement<HTMLElement>(root, "#source-line-count");
  const cursorPosition = requireElement<HTMLElement>(root, "#cursor-position");
  const previewFrame = requireElement<HTMLIFrameElement>(root, "#slide-preview");
  const previewStage = requireElement<HTMLElement>(root, "#preview-stage");
  const previewStatus = requireElement<HTMLElement>(root, "#preview-status");
  const refreshPreviewButton = requireElement<HTMLButtonElement>(root, "#refresh-preview");

  let session: DocumentSession | undefined;
  let previewTimer: number | undefined;
  let messageTimer: number | undefined;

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

    session = {
      document: createEmptyPmakerDocument(),
      fileName: "Untitled presentation.pmaker",
      dirty: true
    };
    displayDocument();
    showMessage("New presentation created.", "success");
  };

  const openDocument = async (): Promise<void> => {
    if (!support.supported || !confirmDiscard()) return;

    setBusy(true);
    clearMessage();

    try {
      const opened = await openPmakerDocument(fileAccess, codec);
      session = {
        document: opened.document,
        fileHandle: opened.fileHandle,
        fileName: opened.fileHandle.name,
        dirty: false
      };
      displayDocument();
      showMessage(`Opened ${opened.fileHandle.name}.`, "success");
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
      refreshDocumentStatus();
      showMessage(`Saved ${session.fileName}.`, "success");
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
      showMessage(`Exported copy: ${handle.name}.`, "success");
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

    welcomePanel.hidden = true;
    workspace.hidden = false;
    titleDisplay.disabled = false;
    titleDisplay.hidden = false;
    titleDisplay.textContent = session.document.manifest.title;
    titleInput.hidden = true;
    titleInput.value = session.document.manifest.title;

    saveButton.disabled = false;
    exportButton.disabled = false;
    pageTitleUpdate();
    renderExplorer();

    const firstSlide = session.document.manifest.chapters
      .flatMap((chapter) => chapter.slides)[0];

    if (firstSlide) selectSlide(firstSlide.id);
    else showEmptyEditor();

    refreshDocumentStatus();
  }

  function pageTitleUpdate(): void {
    if (!session) return;
    titleDisplay.textContent = session.document.manifest.title;
    document.title = `${session.document.manifest.title} — pmaker`;
  }

  function beginDeckRename(): void {
    if (!session) return;

    titleInput.value = session.document.manifest.title;
    titleDisplay.hidden = true;
    titleInput.hidden = false;
    titleInput.focus();
    titleInput.select();
  }

  function finishDeckRename(commit: boolean): void {
    if (!session) return;

    const value = titleInput.value.trim();
    titleInput.hidden = true;
    titleDisplay.hidden = false;

    if (commit && value && value !== session.document.manifest.title) {
      session.document.manifest.title = value;
      markDirty();
      pageTitleUpdate();
    } else {
      titleInput.value = session.document.manifest.title;
    }
  }

  function renderExplorer(): void {
    if (!session) return;

    renderDeckExplorer(
      explorer,
      session.document.manifest,
      session.selectedSlideId,
      {
        onCreateSlide: (chapterId) => {
          const slide = createSlide(session!.document, chapterId);
          markDirty();
          renderExplorer();
          selectSlide(slide.id);
          showMessage("Slide added.", "success");
        },
        onCreateChapter: () => {
          const chapter = createChapter(session!.document.manifest);
          markDirty();
          renderExplorer();
          showMessage(`Created ${chapter.title}.`, "success");
        },
        onDeleteEmptyChapter: (chapterId) => {
          try {
            deleteEmptyChapter(session!.document.manifest, chapterId);
            markDirty();
            renderExplorer();
            showMessage("Chapter deleted.", "success");
          } catch (error) {
            showError(error);
          }
        },
        onSelectSlide: (slideId) => selectSlide(slideId),
        onRenameSlide: (slideId, title) => {
          renameSlide(session!.document.manifest, slideId, title);
          markDirty();
          renderExplorer();
          if (session!.selectedSlideId === slideId) {
            activeSlideTitle.value = title;
          }
        },
        onRenameChapter: (chapterId, title) => {
          renameChapter(session!.document.manifest, chapterId, title);
          markDirty();
          renderExplorer();
        },
        onDuplicateSlide: (slideId) => {
          try {
            const duplicate = duplicateSlide(session!.document, slideId);
            markDirty();
            renderExplorer();
            selectSlide(duplicate.id);
            showMessage("Slide duplicated.", "success");
          } catch (error) {
            showError(error);
          }
        },
        onDeleteSlide: (slideId) => {
          const removedSlide = findSlide(session!.document.manifest, slideId);
          const title = removedSlide?.title ?? "this slide";
          if (!window.confirm(`Delete "${title}"?`)) return;

          const previousOrder = session!.document.manifest.chapters
            .flatMap((chapter) => chapter.slides);
          const oldIndex = previousOrder.findIndex((slide) => slide.id === slideId);
          deleteSlide(session!.document, slideId);
          markDirty();

          const remaining = session!.document.manifest.chapters
            .flatMap((chapter) => chapter.slides);
          const next = remaining[Math.min(Math.max(0, oldIndex), remaining.length - 1)];
          if (next) session!.selectedSlideId = next.id;
          else session!.selectedSlideId = undefined;

          renderExplorer();
          if (next) selectSlide(next.id);
          else showEmptyEditor();
          showMessage("Slide deleted.", "success");
        },
        onMoveSlide: (slideId, targetChapterId, targetSlideId, placeAfter) => {
          try {
            moveSlide(
              session!.document.manifest,
              slideId,
              targetChapterId,
              targetSlideId,
              placeAfter
            );
            markDirty();
            renderExplorer();
            if (session!.selectedSlideId) highlightSelectedSlide();
          } catch (error) {
            showError(error);
          }
        },
        onReorderChapter: (chapterId, targetChapterId, placeAfter) => {
          reorderChapter(
            session!.document.manifest,
            chapterId,
            targetChapterId,
            placeAfter
          );
          markDirty();
          renderExplorer();
          highlightSelectedSlide();
        },
        onAssignSlidePresenter: (slideId, presenterId) => {
          assignSlidePresenter(session!.document.manifest, slideId, presenterId);
          markDirty();
          renderExplorer();
        },
        onAssignChapterPresenter: (chapterId, presenterId) => {
          assignChapterPresenter(session!.document.manifest, chapterId, presenterId);
          markDirty();
          renderExplorer();
          showMessage("Presenter applied to chapter.", "success");
        },
        onManagePresenters: () => {
          openPresenterManager(session!.document.manifest.presenters ?? [], (presenters) => {
            const ids = new Set(presenters.map((presenter) => presenter.id));
            for (const chapter of session!.document.manifest.chapters) {
              if (chapter.presenterId && !ids.has(chapter.presenterId)) {
                delete chapter.presenterId;
              }
              for (const slide of chapter.slides) {
                if (slide.presenterId && !ids.has(slide.presenterId)) {
                  delete slide.presenterId;
                }
              }
            }
            session!.document.manifest.presenters = presenters;
            markDirty();
            renderExplorer();
            showMessage("Presenter list updated.", "success");
          });
        }
      }
    );
  }

  function selectSlide(slideId: string): void {
    if (!session) return;

    const slide = findSlide(session.document.manifest, slideId);
    if (!slide) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) {
      showError(new Error(`The document is missing slide source: ${slide.file}.`));
      return;
    }

    session.selectedSlideId = slideId;
    editor.value = new TextDecoder().decode(file.data);
    editor.scrollTop = 0;
    editorGutter.style.transform = "translateY(0)";
    editor.disabled = false;

    activeSlideTitle.disabled = false;
    activeSlideTitle.value = slide.title ?? fileName(slide.file);
    refreshPreviewButton.disabled = false;
    activeSlidePath.textContent = slide.file;

    updateEditorMetadata();
    renderExplorer();
    renderPreview();
    updateCursorPosition();
  }

  function showEmptyEditor(): void {
    if (!session) return;

    session.selectedSlideId = undefined;
    activeSlideTitle.disabled = true;
    activeSlideTitle.value = "No slide selected";
    activeSlidePath.textContent = "Add a slide from the sidebar.";
    editor.value = "";
    editor.disabled = true;
    lineCount.textContent = "0 lines";
    editorGutter.textContent = "";
    cursorPosition.textContent = "Ln 1, Col 1";
    refreshPreviewButton.disabled = true;
    previewFrame.srcdoc = "";
    previewStatus.textContent = "No slide selected";
  }

  function highlightSelectedSlide(): void {
    if (!session?.selectedSlideId) return;
    const active = explorer.querySelector<HTMLElement>(
      `.slide-row[data-slide-id="${CSS.escape(session.selectedSlideId)}"]`
    );
    explorer.querySelectorAll(".slide-row.is-active").forEach((row) => {
      row.classList.remove("is-active");
    });
    active?.classList.add("is-active");
  }

  function markDirty(): void {
    if (!session) return;
    session.dirty = true;
    refreshDocumentStatus();
  }

  function refreshDocumentStatus(): void {
    if (!session) {
      documentStatus.textContent = "No document";
      return;
    }

    documentStatus.textContent = session.dirty ? "Unsaved changes" : "Saved";
    documentStatus.classList.toggle("is-dirty", session.dirty);
  }

  function updateSource(): void {
    if (!session?.selectedSlideId) return;

    const slide = findSlide(session.document.manifest, session.selectedSlideId);
    if (!slide) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) return;

    file.data = new TextEncoder().encode(editor.value);
    markDirty();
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
    previewTimer = window.setTimeout(renderPreview, 220);
  }

  function renderPreview(): void {
    if (!session?.selectedSlideId) {
      previewFrame.srcdoc = "";
      previewStatus.textContent = "No slide selected";
      return;
    }

    const slide = findSlide(session.document.manifest, session.selectedSlideId);
    if (!slide) return;

    previewFrame.srcdoc = createSlidePreviewSrcDoc(
      session.document,
      slide.file,
      editor.value
    );
    previewStatus.textContent = "Updated";
    updatePreviewScale();
  }

  function updatePreviewScale(): void {
    const availableWidth = previewStage.clientWidth;
    const availableHeight = previewStage.clientHeight;
    if (availableWidth <= 0 || availableHeight <= 0) return;

    const scale = Math.min(availableWidth / 1280, availableHeight / 720);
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
    if (busy) documentStatus.textContent = "Working…";
    else refreshDocumentStatus();
  }

  function clearMessage(): void {
    if (messageTimer !== undefined) window.clearTimeout(messageTimer);
    message.hidden = true;
    message.textContent = "";
    message.className = "message";
  }

  function showMessage(text: string, kind: "success" | "error"): void {
    clearMessage();
    message.textContent = text;
    message.className = `message message-${kind}`;
    message.hidden = false;
    messageTimer = window.setTimeout(clearMessage, 3200);
  }

  function showError(error: unknown): void {
    const description = error instanceof Error ? error.message : String(error);
    showMessage(description, "error");
  }

  function findSlide(manifest: DeckManifest, slideId: string): SlideReference | undefined {
    return manifest.chapters.flatMap((chapter) => chapter.slides)
      .find((slide) => slide.id === slideId);
  }

  titleDisplay.addEventListener("click", beginDeckRename);
  titleInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finishDeckRename(true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      finishDeckRename(false);
    }
  });
  titleInput.addEventListener("blur", () => finishDeckRename(true));

  activeSlideTitle.addEventListener("input", () => {
    if (!session?.selectedSlideId || !activeSlideTitle.value.trim()) return;
    renameSlide(session.document.manifest, session.selectedSlideId, activeSlideTitle.value);
    markDirty();
    renderExplorer();
  });

  activeSlideTitle.addEventListener("blur", () => {
    if (!session?.selectedSlideId) return;
    const slide = findSlide(session.document.manifest, session.selectedSlideId);
    if (slide) activeSlideTitle.value = slide.title ?? fileName(slide.file);
  });

  newButton.addEventListener("click", createNew);
  welcomeNewButton.addEventListener("click", createNew);
  openButton.addEventListener("click", () => void openDocument());
  welcomeOpenButton.addEventListener("click", () => void openDocument());
  saveButton.addEventListener("click", () => void saveDocument());
  exportButton.addEventListener("click", () => void exportCopy());

  refreshPreviewButton.addEventListener("click", renderPreview);
  refreshPreviewButton.disabled = true;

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
      if (editor.value.slice(lineStart, lineStart + 2) === "  ") {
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
