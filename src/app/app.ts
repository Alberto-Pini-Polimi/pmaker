import { FflateArchiveCodec } from "../adapters/archive/fflate-archive-codec";
import { BrowserPmakerFileAccess, getFileAccessSupport } from "../adapters/file-access/browser-pmaker-file-access";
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
          <div>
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

        <section id="deck-panel" class="deck-panel" hidden>
          <div class="deck-summary">
            <div>
              <div class="eyebrow">OPEN PRESENTATION</div>
              <h2 id="deck-title"></h2>
              <p id="deck-description" class="muted"></p>
            </div>
            <div class="deck-stat">
              <strong id="slide-count">0</strong>
              <span>slides</span>
            </div>
          </div>

          <div class="workspace-grid">
            <section class="content-card">
              <div class="card-heading">
                <div>
                  <div class="eyebrow">STRUCTURE</div>
                  <h3>Chapters and slides</h3>
                </div>
                <span id="chapter-count" class="subtle-count">0 chapters</span>
              </div>
              <div id="chapter-list" class="chapter-list"></div>
            </section>

            <section class="content-card selected-slide-card">
              <div class="eyebrow">SLIDE SOURCE</div>
              <h3 id="selected-slide-title">Select a slide</h3>
              <p id="selected-slide-path" class="file-path">The source path will appear here.</p>
              <div id="selected-slide-state" class="source-state">
                <span class="source-state-icon">HTML</span>
                <p>Choose a slide to inspect its embedded HTML source.</p>
              </div>
              <p class="muted small">
                The HTML editor and live preview are the next implementation step.
              </p>
            </section>
          </div>
        </section>

        <footer class="main-footer">
          <span>PMaker rebuild · Single-file document workflow</span>
          <span>HTML is the source of truth</span>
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
  const welcomePanel = requireElement<HTMLElement>(root, "#welcome-panel");
  const deckPanel = requireElement<HTMLElement>(root, "#deck-panel");
  const pageTitle = requireElement<HTMLElement>(root, "#page-title");
  const documentStatus = requireElement<HTMLElement>(root, "#document-status");
  const browserWarning = requireElement<HTMLElement>(root, "#browser-warning");
  const browserWarningText = requireElement<HTMLElement>(root, "#browser-warning-text");
  const message = requireElement<HTMLElement>(root, "#message");
  const navigation = requireElement<HTMLElement>(root, "#deck-navigation");
  const deckTitle = requireElement<HTMLElement>(root, "#deck-title");
  const deckDescription = requireElement<HTMLElement>(root, "#deck-description");
  const slideCount = requireElement<HTMLElement>(root, "#slide-count");
  const chapterCount = requireElement<HTMLElement>(root, "#chapter-count");
  const chapterList = requireElement<HTMLElement>(root, "#chapter-list");
  const selectedSlideTitle = requireElement<HTMLElement>(root, "#selected-slide-title");
  const selectedSlidePath = requireElement<HTMLElement>(root, "#selected-slide-path");
  const selectedSlideState = requireElement<HTMLElement>(root, "#selected-slide-state");

  let session: DocumentSession | undefined;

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

  const createNew = (): void => {
    if (!support.supported || !confirmDiscard()) return;

    const document = createEmptyPmakerDocument();
    session = {
      document,
      fileName: "Untitled presentation.pmaker",
      dirty: true
    };
    displayDocument();
    setMessage("New presentation created. Save it to a .pmaker file when ready.", "success");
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
      setMessage(`Opened ${opened.fileHandle.name}.`, "success");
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
      setMessage(`Exported a copy to ${handle.name}. The current document remains ${session.fileName}.`, "success");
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
    deckPanel.hidden = false;

    const totalSlides = countSlides(manifest);
    pageTitle.textContent = manifest.title;
    documentStatus.textContent = session.dirty ? "Not saved" : "Saved";
    deckTitle.textContent = manifest.title;
    deckDescription.textContent = session.fileHandle
      ? session.fileName
      : "New presentation · not saved yet";
    slideCount.textContent = String(totalSlides);
    chapterCount.textContent = `${manifest.chapters.length} chapters`;

    saveButton.disabled = false;
    exportButton.disabled = false;
    navigation.replaceChildren();
    chapterList.replaceChildren();

    for (const chapter of manifest.chapters) {
      const navGroup = document.createElement("div");
      navGroup.className = "nav-group";

      const navHeading = document.createElement("div");
      navHeading.className = "nav-group-title";
      navHeading.textContent = chapter.title;
      navGroup.append(navHeading);
      navigation.append(navGroup);

      const chapterSection = document.createElement("section");
      chapterSection.className = "chapter-section";

      const chapterHeading = document.createElement("div");
      chapterHeading.className = "chapter-heading";
      const chapterName = document.createElement("span");
      chapterName.textContent = chapter.title;
      const chapterCountLabel = document.createElement("span");
      chapterCountLabel.className = "subtle-count";
      chapterCountLabel.textContent = String(chapter.slides.length);
      chapterHeading.append(chapterName, chapterCountLabel);

      const slideList = document.createElement("div");
      slideList.className = "slide-list";

      for (const slide of chapter.slides) {
        const slideButton = createSlideButton(slide, () => inspectSlide(slide));
        slideList.append(slideButton);
      }

      chapterSection.append(chapterHeading, slideList);
      chapterList.append(chapterSection);
    }

    if (totalSlides === 0) {
      const empty = document.createElement("p");
      empty.className = "muted small";
      empty.textContent = "This presentation does not contain any slides yet.";
      chapterList.append(empty);
    }

    selectedSlideTitle.textContent = "Select a slide";
    selectedSlidePath.textContent = "The source path will appear here.";
    selectedSlideState.replaceChildren();
    const badge = document.createElement("span");
    badge.className = "source-state-icon";
    badge.textContent = "HTML";
    const hint = document.createElement("p");
    hint.textContent = "Choose a slide to inspect its embedded HTML source.";
    selectedSlideState.append(badge, hint);
  }

  function inspectSlide(slide: SlideReference): void {
    if (!session) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) {
      showError(new Error(`The document is missing slide source: ${slide.file}.`));
      return;
    }

    const html = new TextDecoder().decode(file.data);
    selectedSlideTitle.textContent = slide.title ?? fileName(slide.file);
    selectedSlidePath.textContent = slide.file;
    selectedSlideState.replaceChildren();

    const badge = document.createElement("span");
    badge.className = "source-state-icon";
    badge.textContent = "HTML";

    const description = document.createElement("p");
    description.textContent = `Source loaded · ${html.length.toLocaleString()} characters`;

    selectedSlideState.append(badge, description);

    for (const active of root.querySelectorAll(".slide-nav-item.is-active")) {
      active.classList.remove("is-active");
    }
    const selected = Array.from(root.querySelectorAll<HTMLButtonElement>(".slide-nav-item"))
      .find((button) => button.dataset.slideId === slide.id);
    selected?.classList.add("is-active");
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
    marker.textContent = "—";

    const label = document.createElement("span");
    label.className = "slide-nav-label";
    label.textContent = slide.title ?? fileName(slide.file);

    button.append(marker, label);
    button.addEventListener("click", onSelect);

    return button;
  }

  function setBusy(busy: boolean): void {
    newButton.disabled = busy || !support.supported;
    welcomeNewButton.disabled = busy || !support.supported;
    openButton.disabled = busy || !support.supported;
    welcomeOpenButton.disabled = busy || !support.supported;
    saveButton.disabled = busy || !session || !support.supported;
    exportButton.disabled = busy || !session || !support.supported;
    if (busy) documentStatus.textContent = "Working…";
    else if (session) documentStatus.textContent = session.dirty ? "Not saved" : "Saved";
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

  window.addEventListener("keydown", (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      void saveDocument();
    }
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
