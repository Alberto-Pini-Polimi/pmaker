import { FflateArchiveCodec } from "../adapters/archive/fflate-archive-codec";
import { BrowserDeckRepository } from "../adapters/filesystem/browser-deck-repository";
import {
  countSlides,
  type DeckManifest,
  type SlideReference
} from "../core/model/deck-manifest";
import { importPmakerArchive } from "../core/use-cases/import-pmaker-archive";
import { openDeckDirectory } from "../core/use-cases/open-deck-directory";

interface LoadedDeck {
  manifest: DeckManifest;
  description: string;
  readSlide(slideId: string): Promise<string>;
}

export function mountApp(root: HTMLElement): void {
  const repository = new BrowserDeckRepository();
  const archiveCodec = new FflateArchiveCodec();

  root.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <a class="brand" href="#" aria-label="PMaker home">
          <span class="brand-mark">P</span>
          <span>pmaker</span>
          <span class="brand-version">rebuild</span>
        </a>

        <div class="sidebar-actions">
          <button class="button button-primary" id="open-folder" type="button">
            <span aria-hidden="true">＋</span> Open deck folder
          </button>
          <button class="button button-secondary" id="import-archive" type="button">
            Import .pmaker
          </button>
          <input id="archive-input" type="file" accept=".pmaker,.zip,application/zip" hidden />
        </div>

        <div class="sidebar-label">PRESENTATION</div>
        <nav id="deck-navigation" class="deck-navigation" aria-label="Deck structure">
          <p class="muted small">No deck opened</p>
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
            <h1 id="page-title">Start with a deck</h1>
          </div>
          <div class="topbar-status" id="connection-status">Not connected</div>
        </header>

        <div id="message" class="message" role="status" aria-live="polite" hidden></div>

        <section id="welcome-panel" class="welcome-panel">
          <div class="welcome-copy">
            <div class="eyebrow">THE NEW PMAKER</div>
            <h2>Presentations that stay editable.</h2>
            <p>
              A local-first slide editor built around ordinary HTML files.
              Open a working directory or inspect a portable .pmaker archive.
            </p>
            <div class="welcome-actions">
              <button class="button button-primary button-large" id="welcome-open-folder" type="button">
                Open a folder
              </button>
              <button class="button button-secondary button-large" id="welcome-import" type="button">
                Import an archive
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
            <span>HTML-native</span><span>·</span><span>Browser-based</span><span>·</span><span>Static hosting ready</span>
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
              <p id="selected-slide-path" class="file-path">The source file will appear here.</p>
              <div id="selected-slide-state" class="source-state">
                <span class="source-state-icon">HTML</span>
                <p>Choose a slide to verify that its source can be read.</p>
              </div>
              <p class="muted small">
                The editor and live preview are the next implementation step.
              </p>
            </section>
          </div>
        </section>

        <footer class="main-footer">
          <span>PMaker rebuild · Architecture foundation</span>
          <span>HTML is the source of truth</span>
        </footer>
      </main>
    </div>
  `;

  const openFolderButton = requireElement<HTMLButtonElement>(root, "#open-folder");
  const welcomeOpenFolderButton = requireElement<HTMLButtonElement>(root, "#welcome-open-folder");
  const importButton = requireElement<HTMLButtonElement>(root, "#import-archive");
  const welcomeImportButton = requireElement<HTMLButtonElement>(root, "#welcome-import");
  const archiveInput = requireElement<HTMLInputElement>(root, "#archive-input");
  const welcomePanel = requireElement<HTMLElement>(root, "#welcome-panel");
  const deckPanel = requireElement<HTMLElement>(root, "#deck-panel");
  const pageTitle = requireElement<HTMLElement>(root, "#page-title");
  const connectionStatus = requireElement<HTMLElement>(root, "#connection-status");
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

  let statusLabel = "Not connected";

  const openFolder = async (): Promise<void> => {
    setBusy(true);
    clearMessage();

    try {
      const workspace = await openDeckDirectory(repository);
      displayDeck({
        manifest: workspace.manifest,
        description: "Working directory · changes can be saved directly to disk",
        readSlide: (slideId) => workspace.readSlide(slideId)
      });
      setMessage("Deck manifest loaded successfully.", "success");
    } catch (error) {
      if (!isAbortError(error)) showError(error);
    } finally {
      setBusy(false);
    }
  };

  const importArchive = async (file: File): Promise<void> => {
    setBusy(true);
    clearMessage();

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const archive = await importPmakerArchive(archiveCodec, bytes);
      const files = new Map(archive.files.map((entry) => [entry.path, entry.data]));

      displayDeck({
        manifest: archive.manifest,
        description: `Archive · ${file.name} · imported in read-only mode`,
        readSlide: async (slideId) => {
          const slide = archive.manifest.chapters
            .flatMap((chapter) => chapter.slides)
            .find((candidate) => candidate.id === slideId);

          if (!slide) throw new Error(`Slide not found: ${slideId}.`);

          const content = files.get(slide.file);
          if (!content) throw new Error(`Slide file missing from archive: ${slide.file}.`);

          return new TextDecoder().decode(content);
        }
      });

      setMessage("Archive opened and its slide sources are available.", "success");
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
      archiveInput.value = "";
    }
  };

  function displayDeck(deck: LoadedDeck): void {
    welcomePanel.hidden = true;
    deckPanel.hidden = false;

    const totalSlides = countSlides(deck.manifest);
    pageTitle.textContent = deck.manifest.title;
    statusLabel = deck.description.startsWith("Working directory")
      ? "Directory mode"
      : "Archive mode";
    connectionStatus.textContent = statusLabel;
    deckTitle.textContent = deck.manifest.title;
    deckDescription.textContent = deck.description;
    slideCount.textContent = String(totalSlides);
    chapterCount.textContent = `${deck.manifest.chapters.length} chapters`;

    navigation.replaceChildren();
    chapterList.replaceChildren();

    for (const chapter of deck.manifest.chapters) {
      const navGroup = document.createElement("div");
      navGroup.className = "nav-group";

      const navHeading = document.createElement("div");
      navHeading.className = "nav-group-title";
      navHeading.textContent = chapter.title;
      navGroup.append(navHeading);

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
        const slideButton = createSlideButton(slide, async () => {
          try {
            const html = await deck.readSlide(slide.id);
            selectedSlideTitle.textContent = slide.title ?? fileName(slide.file);
            selectedSlidePath.textContent = slide.file;
            selectedSlideState.replaceChildren();

            const badge = document.createElement("span");
            badge.className = "source-state-icon";
            badge.textContent = "HTML";

            const description = document.createElement("p");
            description.textContent = `Source loaded · ${html.length.toLocaleString()} characters`;

            selectedSlideState.append(badge, description);
            setMessage(`Loaded source for ${slide.title ?? slide.file}.`, "success");
          } catch (error) {
            showError(error);
          }
        });

        slideList.append(slideButton);
      }

      chapterSection.append(chapterHeading, slideList);
      chapterList.append(chapterSection);
      navigation.append(navGroup);
    }

    if (totalSlides === 0) {
      const empty = document.createElement("p");
      empty.className = "muted small";
      empty.textContent = "This deck does not contain any slides yet.";
      chapterList.append(empty);
    }

    selectedSlideTitle.textContent = "Select a slide";
    selectedSlidePath.textContent = "The source file will appear here.";
    selectedSlideState.replaceChildren();
    const badge = document.createElement("span");
    badge.className = "source-state-icon";
    badge.textContent = "HTML";
    const hint = document.createElement("p");
    hint.textContent = "Choose a slide to verify that its source can be read.";
    selectedSlideState.append(badge, hint);
  }

  function createSlideButton(
    slide: SlideReference,
    onSelect: () => Promise<void>
  ): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slide-nav-item";

    const marker = document.createElement("span");
    marker.className = "slide-marker";
    marker.textContent = "—";

    const label = document.createElement("span");
    label.className = "slide-nav-label";
    label.textContent = slide.title ?? fileName(slide.file);

    button.append(marker, label);
    button.addEventListener("click", () => {
      for (const active of root.querySelectorAll(".slide-nav-item.is-active")) {
        active.classList.remove("is-active");
      }
      button.classList.add("is-active");
      void onSelect();
    });

    return button;
  }

  function setBusy(busy: boolean): void {
    openFolderButton.disabled = busy;
    welcomeOpenFolderButton.disabled = busy;
    importButton.disabled = busy;
    welcomeImportButton.disabled = busy;
    connectionStatus.textContent = busy ? "Loading…" : statusLabel;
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

  openFolderButton.addEventListener("click", () => void openFolder());
  welcomeOpenFolderButton.addEventListener("click", () => void openFolder());
  importButton.addEventListener("click", () => archiveInput.click());
  welcomeImportButton.addEventListener("click", () => archiveInput.click());
  archiveInput.addEventListener("change", () => {
    const file = archiveInput.files?.[0];
    if (file) void importArchive(file);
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
