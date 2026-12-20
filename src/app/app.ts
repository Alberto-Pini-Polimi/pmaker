import { FflateArchiveCodec } from "../adapters/archive/fflate-archive-codec";
import { BrowserPmakerFileAccess, getFileAccessSupport } from "../adapters/file-access/browser-pmaker-file-access";
import { applyPreviewTextEdit, createSlidePreviewSrcDoc } from "../adapters/preview/slide-preview-document";
import type { PmakerDocument } from "../core/model/pmaker-document";
import {
  getPresentationSettings,
  type DeckManifest,
  type HeaderFooterOverlay,
  type OverlayBounds,
  type PresentationSettings,
  type PresentationOverlay,
  type SlideReference
} from "../core/model/deck-manifest";
import type { PmakerFileHandle } from "../core/ports/pmaker-file-access";
import {
  assignChapterPresenter,
  assignSlidePresenter,
  createChapter,
  createSlide,
  deleteChapter,
  deleteSlide,
  duplicateSlide,
  moveSlide,
  renameChapter,
  renameSlide,
  reorderChapter
} from "../core/use-cases/deck-structure";
import { createEmptyPmakerDocument } from "../core/use-cases/create-empty-pmaker-document";
import { getPresentationLayoutConstraints } from "../core/use-cases/presentation-overlays";
import {
  mountPresentationSettingsSidebar,
  type DocumentOverlayPalette,
  type PresentationSettingsSidebarHandle
} from "../features/presentation-overlays/presentation-settings-sidebar";
import { openPmakerDocument } from "../core/use-cases/open-pmaker-document";
import {
  exportPmakerCopy,
  savePmakerDocument,
  type PmakerSaveDiagnostics
} from "../core/use-cases/save-pmaker-document";
import { renderDeckExplorer } from "../features/deck-explorer/deck-explorer";
import { openPresenterManager } from "../features/presenters/presenter-dialog";
import { PillScrollbar } from "../ui/pill-scrollbar";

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
        <div class="file-action-group" role="group" aria-label="Presentation file actions">
          <button class="header-button file-action-button" id="new-presentation" type="button" title="New presentation" aria-label="New presentation">
            <svg class="file-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"></path><path d="M13 3v7h7M12 13v6M9 16h6"></path></svg>
            <span class="file-action-label">New</span>
          </button>
          <button class="header-button file-action-button" id="open-presentation" type="button" title="Open a .pmaker presentation" aria-label="Open presentation">
            <svg class="file-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v1"></path><path d="M3 10h18l-2 10H5z"></path></svg>
            <span class="file-action-label">Open</span>
          </button>
          <button class="header-button file-action-button" id="export-copy" type="button" disabled title="Export a separate copy" aria-label="Export copy">
            <svg class="file-action-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"></path><path d="M12 14h4m-2-2v4"></path></svg>
            <span class="file-action-label">Export</span>
          </button>
          <button class="header-button header-button-primary file-action-button file-action-save" id="save-document" type="button" disabled title="Save presentation (Ctrl+S)" aria-label="Save presentation">
            <svg class="file-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3z"></path><path d="M7 3v6h10V3M7 21v-7h10v7"></path></svg>
            <span class="file-action-label">Save</span>
            <kbd>Ctrl S</kbd>
          </button>
        </div>
        <button class="header-icon-button presentation-settings-button" id="presentation-settings" type="button" disabled aria-label="Presentation settings" title="Presentation settings">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"></path><path d="m19.4 15 .1.1a1.7 1.7 0 0 1-2.4 2.4l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a1.7 1.7 0 0 1-3.4 0v-.2a1.7 1.7 0 0 0-2.9-1.2l-.1.1a1.7 1.7 0 1 1-2.4-2.4l.1-.1a1.7 1.7 0 0 0-1.2-2.9H4a1.7 1.7 0 0 1 0-3.4h.2a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a1.7 1.7 0 1 1 2.4-2.4l.1.1a1.7 1.7 0 0 0 2.9-1.2V2.1a1.7 1.7 0 0 1 3.4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a1.7 1.7 0 1 1 2.4 2.4l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a1.7 1.7 0 0 1 0 3.4h-.2a1.7 1.7 0 0 0-1.2 2.9Z"></path></svg>
        </button>
        <button class="header-button presentation-action-button" id="present-slides" type="button" disabled aria-pressed="false" title="Present current slide">
          <svg class="file-action-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="1.8"></rect><path d="M12 17v4M8 21h8M8 9l2.5 2.5L16 7"></path></svg>
          <span class="presentation-action-label">Present</span>
        </button>
        <button class="header-icon-button" id="toggle-code-view" type="button" disabled aria-pressed="false" aria-label="Hide code editor" title="Hide code editor">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M9 4v16"></path><path d="m15 9-3 3 3 3"></path></svg>
        </button>
        <button class="header-icon-button" id="theme-toggle" type="button" aria-label="Color theme: System" title="Color theme: System">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 21h8M12 17v4"></path></svg>
        </button>
      </header>

      <div id="browser-warning" class="browser-warning" role="alert" hidden>
        <strong>Unsupported browser environment</strong>
        <span id="browser-warning-text"></span>
      </div>

      <div id="message" class="message" role="status" aria-live="polite" hidden></div>

      <section id="welcome-panel" class="welcome-panel">
        <div class="welcome-card">
          <div class="welcome-mark">P</div>
          <h1>Make ideas<br>presentable.</h1>
          <div class="welcome-actions">
            <button class="button button-primary button-large" id="welcome-new" type="button">＋ New presentation</button>
            <button class="button button-secondary button-large" id="welcome-open" type="button">Open .pmaker</button>
          </div>
        </div>
      </section>

      <div id="workspace" class="workspace" hidden>
        <aside class="studio-sidebar">
          <div id="deck-explorer" class="deck-explorer" aria-label="Deck structure"></div>
        </aside>

        <div
          id="sidebar-resizer"
          class="sidebar-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          aria-valuemin="210"
          aria-valuemax="500"
          aria-valuenow="278"
          tabindex="0"
        ></div>

        <main class="studio-main">
          <div class="editor-split">
            <section class="editor-panel" aria-label="HTML source editor">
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
                <span id="cursor-position">Ln 1, Col 1</span>
              </div>
            </section>

            <div
              id="editor-preview-resizer"
              class="editor-preview-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize code and preview"
              aria-valuemin="260"
              aria-valuemax="1200"
              aria-valuenow="700"
              tabindex="0"
            ></div>

            <section class="preview-panel" aria-label="Slide preview">
              <div class="preview-toolbar" aria-label="Preview navigation">
                <div class="preview-toolbar-controls" role="group" aria-label="Move through data steps and slides">
                  <button id="preview-previous" class="preview-navigation-button" type="button" disabled title="Previous data step or slide" aria-label="Previous data step or slide">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"></path></svg>
                  </button>
                  <button id="preview-next" class="preview-navigation-button" type="button" disabled title="Next data step or slide" aria-label="Next data step or slide">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"></path></svg>
                  </button>
                </div>
                <div class="preview-toolbar-position" aria-live="polite">
                  <span id="preview-slide-position" class="preview-toolbar-slide">Slide — / —</span>
                  <span class="preview-toolbar-divider"></span>
                  <span id="preview-step-position">Step — / —</span>
                </div>
                <span class="preview-toolbar-shortcuts" aria-hidden="true">← →</span>
              </div>
              <div class="preview-content">
                <div class="preview-stage" id="preview-stage">
                  <iframe
                    id="slide-preview"
                    title="Slide preview"
                    sandbox="allow-scripts"
                    referrerpolicy="no-referrer"
                  ></iframe>
                  <div id="presentation-overlay-layer" class="presentation-overlay-layer" aria-label="Presentation overlays"></div>
                </div>
              </div>
              <div id="presentation-hint" class="presentation-hint" role="status" aria-live="polite" hidden>
                Press Esc to return to the editor
              </div>
            </section>
          </div>
        </main>
        <aside id="presentation-settings-sidebar" class="presentation-settings-sidebar" aria-label="Presentation settings" hidden>
          <header class="presentation-settings-header">
            <div><span class="settings-eyebrow">SETTINGS</span><h2>Presentation</h2></div>
            <button type="button" class="presentation-settings-close" aria-label="Close presentation settings">×</button>
          </header>
          <div id="presentation-settings-scroll" class="presentation-settings-scroll">
            <div id="presentation-settings-content"></div>
          </div>
          <footer class="presentation-settings-footer">
            <span id="overlay-position-hint">Drag the indicator on the slide to move it.</span>
            <button type="button" id="overlay-edit-position-link-footer" class="button button-secondary">Adjust position</button>
            <button type="button" id="finish-overlay-editing" class="button button-primary" hidden>Done</button>
          </footer>
        </aside>
      </div>
    </div>
  `;

  const newButton = requireElement<HTMLButtonElement>(root, "#new-presentation");
  const welcomeNewButton = requireElement<HTMLButtonElement>(root, "#welcome-new");
  const openButton = requireElement<HTMLButtonElement>(root, "#open-presentation");
  const welcomeOpenButton = requireElement<HTMLButtonElement>(root, "#welcome-open");
  const saveButton = requireElement<HTMLButtonElement>(root, "#save-document");
  const exportButton = requireElement<HTMLButtonElement>(root, "#export-copy");
  const presentButton = requireElement<HTMLButtonElement>(root, "#present-slides");
  const presentationSettingsButton = requireElement<HTMLButtonElement>(root, "#presentation-settings");
  const presentationSettingsSidebar = requireElement<HTMLElement>(root, "#presentation-settings-sidebar");
  const presentationSettingsScroll = requireElement<HTMLElement>(root, "#presentation-settings-scroll");
  const presentationSettingsContent = requireElement<HTMLElement>(root, "#presentation-settings-content");
  const finishOverlayEditingButton = requireElement<HTMLButtonElement>(root, "#finish-overlay-editing");
  const overlayEditPositionFooterButton = requireElement<HTMLButtonElement>(root, "#overlay-edit-position-link-footer");
  const overlayPositionHint = requireElement<HTMLElement>(root, "#overlay-position-hint");
  const presentationSettingsFooter = requireElement<HTMLElement>(root, ".presentation-settings-footer");
  const titleDisplay = requireElement<HTMLButtonElement>(root, "#deck-title-display");
  const titleInput = requireElement<HTMLInputElement>(root, "#deck-title-input");
  const welcomePanel = requireElement<HTMLElement>(root, "#welcome-panel");
  const workspace = requireElement<HTMLElement>(root, "#workspace");
  const editorSplit = requireElement<HTMLElement>(root, ".editor-split");
  const editorPreviewResizer = requireElement<HTMLElement>(root, "#editor-preview-resizer");
  const toggleCodeViewButton = requireElement<HTMLButtonElement>(root, "#toggle-code-view");
  const themeToggleButton = requireElement<HTMLButtonElement>(root, "#theme-toggle");
  const appShell = requireElement<HTMLElement>(root, ".app-shell");
  const documentStatus = requireElement<HTMLElement>(root, "#document-status");
  const browserWarning = requireElement<HTMLElement>(root, "#browser-warning");
  const browserWarningText = requireElement<HTMLElement>(root, "#browser-warning-text");
  const message = requireElement<HTMLElement>(root, "#message");
  const explorer = requireElement<HTMLElement>(root, "#deck-explorer");
  const sidebarResizer = requireElement<HTMLElement>(root, "#sidebar-resizer");
  const editor = requireElement<HTMLTextAreaElement>(root, "#html-editor");
  const editorWrap = requireElement<HTMLElement>(root, ".editor-wrap");
  const editorGutter = requireElement<HTMLElement>(root, "#editor-gutter");
  const cursorPosition = requireElement<HTMLElement>(root, "#cursor-position");
  const previewPanel = requireElement<HTMLElement>(root, ".preview-panel");
  const previewFrame = requireElement<HTMLIFrameElement>(root, "#slide-preview");
  const previewStage = requireElement<HTMLElement>(root, "#preview-stage");
  const presentationOverlayLayer = requireElement<HTMLElement>(root, "#presentation-overlay-layer");
  const presentationHint = requireElement<HTMLElement>(root, "#presentation-hint");
  const previewPreviousButton = requireElement<HTMLButtonElement>(root, "#preview-previous");
  const previewNextButton = requireElement<HTMLButtonElement>(root, "#preview-next");
  const previewSlidePosition = requireElement<HTMLElement>(root, "#preview-slide-position");
  const previewStepPosition = requireElement<HTMLElement>(root, "#preview-step-position");
  const editorVerticalScrollbar = new PillScrollbar(editor, editorWrap, { axis: "vertical" });
  const editorHorizontalScrollbar = new PillScrollbar(editor, editorWrap, {
    axis: "horizontal",
    insetStart: 54,
    insetEnd: 8
  });

  let explorerScrollbar: PillScrollbar | undefined;
  let settingsScrollbar: PillScrollbar | undefined;
  let settingsSidebarHandle: PresentationSettingsSidebarHandle | undefined;
  let session: DocumentSession | undefined;
  let previewTimer: number | undefined;
  let messageTimer: number | undefined;
  let previewStateTimer: number | undefined;
  let previewRevision = 0;
  let previewBuild = 1;
  let previewTotalBuilds = 1;
  let previewStateReady = false;
  let pendingPreviewBuild: "end" | undefined;
  let presentationMode = false;
  let overlayEditing = false;
  let overlayDragState: {
    pointerId: number;
    overlay: PresentationOverlay;
    element: HTMLElement;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    layerWidth: number;
    layerHeight: number;
    startBounds: OverlayBounds;
    changed: boolean;
  } | undefined;
  let presentationHintTimer: number | undefined;

  type ThemePreference = "system" | "light" | "dark";
  const systemColorScheme = window.matchMedia("(prefers-color-scheme: dark)");

  const themeIcons: Record<ThemePreference, string> = {
    system: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 21h8M12 17v4"></path></svg>',
    light: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>',
    dark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"></path></svg>'
  };

  function readThemePreference(): ThemePreference {
    try {
      const stored = localStorage.getItem("pmaker-theme");
      if (stored === "light" || stored === "dark" || stored === "system") return stored;
    } catch {
      // The app still works when browser storage is unavailable.
    }
    return "system";
  }

  let themePreference: ThemePreference = readThemePreference();

  function updateThemeToggle(): void {
    const order: ThemePreference[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(themePreference) + 1) % order.length];
    const label = themePreference[0].toUpperCase() + themePreference.slice(1);
    themeToggleButton.innerHTML = themeIcons[themePreference];
    themeToggleButton.title = `Theme: ${label} · click to switch to ${next}`;
    themeToggleButton.setAttribute(
      "aria-label",
      `Color theme: ${label}. Activate to switch to ${next}.`
    );
  }

  function applyTheme(): void {
    const resolved = themePreference === "system"
      ? (systemColorScheme.matches ? "dark" : "light")
      : themePreference;

    appShell.dataset.theme = resolved;
    document.body.dataset.pmakerTheme = resolved;
    updateThemeToggle();
  }

  themeToggleButton.addEventListener("click", () => {
    const order: ThemePreference[] = ["system", "light", "dark"];
    themePreference = order[(order.indexOf(themePreference) + 1) % order.length];
    try {
      localStorage.setItem("pmaker-theme", themePreference);
    } catch {
      // Theme selection remains active for the current page session.
    }
    applyTheme();
  });

  systemColorScheme.addEventListener("change", () => {
    if (themePreference === "system") applyTheme();
  });

  applyTheme();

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

  let resizingSidebar = false;
  let sidebarPointerId: number | undefined;
  const defaultSidebarWidth = 278;
  const minSidebarWidth = 210;
  const maxSidebarWidth = 500;

  function setSidebarWidth(width: number): void {
    const nextWidth = Math.max(minSidebarWidth, Math.min(maxSidebarWidth, width));
    workspace.style.setProperty("--sidebar-width", `${nextWidth}px`);
    sidebarResizer.setAttribute("aria-valuenow", String(Math.round(nextWidth)));
    updatePreviewScale();
  }

  sidebarResizer.addEventListener("pointerdown", (event: PointerEvent) => {
    if (event.button !== 0) return;
    resizingSidebar = true;
    sidebarPointerId = event.pointerId;
    sidebarResizer.setPointerCapture(event.pointerId);
    document.body.classList.add("is-resizing-sidebar");
    event.preventDefault();
  });

  sidebarResizer.addEventListener("pointermove", (event: PointerEvent) => {
    if (!resizingSidebar || event.pointerId !== sidebarPointerId) return;
    const workspaceLeft = workspace.getBoundingClientRect().left;
    setSidebarWidth(event.clientX - workspaceLeft);
  });

  const finishSidebarResize = (event: PointerEvent): void => {
    if (!resizingSidebar || event.pointerId !== sidebarPointerId) return;
    resizingSidebar = false;
    sidebarPointerId = undefined;
    document.body.classList.remove("is-resizing-sidebar");
    if (sidebarResizer.hasPointerCapture(event.pointerId)) {
      sidebarResizer.releasePointerCapture(event.pointerId);
    }
  };

  sidebarResizer.addEventListener("pointerup", finishSidebarResize);
  sidebarResizer.addEventListener("pointercancel", finishSidebarResize);
  sidebarResizer.addEventListener("lostpointercapture", () => {
    resizingSidebar = false;
    sidebarPointerId = undefined;
    document.body.classList.remove("is-resizing-sidebar");
  });

  sidebarResizer.addEventListener("dblclick", () => setSidebarWidth(defaultSidebarWidth));
  sidebarResizer.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home") return;
    event.preventDefault();
    const current = Number.parseFloat(
      getComputedStyle(workspace).getPropertyValue("--sidebar-width")
    ) || defaultSidebarWidth;
    if (event.key === "Home") setSidebarWidth(defaultSidebarWidth);
    else setSidebarWidth(current + (event.key === "ArrowRight" ? 16 : -16));
  });

  let resizingEditorPreview = false;
  let editorPreviewPointerId: number | undefined;
  const defaultEditorPaneRatio = 0.52;
  const minEditorPaneWidth = 260;
  const minPreviewPaneWidth = 260;

  function setEditorPaneWidth(width: number): void {
    const available = editorSplit.clientWidth - 6;
    const paneMinimum = Math.min(minEditorPaneWidth, window.innerWidth * 0.3);
    const maximum = Math.max(paneMinimum, available - Math.min(minPreviewPaneWidth, paneMinimum));
    const nextWidth = Math.max(paneMinimum, Math.min(maximum, width));
    editorSplit.style.setProperty("--editor-pane-width", `${nextWidth}px`);
    editorPreviewResizer.setAttribute("aria-valuenow", String(Math.round(nextWidth)));
    updatePreviewScale();
  }

  function resetEditorPaneWidth(): void {
    const width = editorSplit.clientWidth * defaultEditorPaneRatio;
    setEditorPaneWidth(width);
  }

  editorPreviewResizer.addEventListener("pointerdown", (event: PointerEvent) => {
    if (event.button !== 0 || workspace.classList.contains("preview-only")) return;
    resizingEditorPreview = true;
    editorPreviewPointerId = event.pointerId;
    editorPreviewResizer.setPointerCapture(event.pointerId);
    document.body.classList.add("is-resizing-sidebar");
    event.preventDefault();
  });

  editorPreviewResizer.addEventListener("pointermove", (event: PointerEvent) => {
    if (!resizingEditorPreview || event.pointerId !== editorPreviewPointerId) return;
    const splitLeft = editorSplit.getBoundingClientRect().left;
    setEditorPaneWidth(event.clientX - splitLeft);
  });

  const finishEditorPreviewResize = (event: PointerEvent): void => {
    if (!resizingEditorPreview || event.pointerId !== editorPreviewPointerId) return;
    resizingEditorPreview = false;
    editorPreviewPointerId = undefined;
    document.body.classList.remove("is-resizing-sidebar");
    if (editorPreviewResizer.hasPointerCapture(event.pointerId)) {
      editorPreviewResizer.releasePointerCapture(event.pointerId);
    }
  };

  editorPreviewResizer.addEventListener("pointerup", finishEditorPreviewResize);
  editorPreviewResizer.addEventListener("pointercancel", finishEditorPreviewResize);
  editorPreviewResizer.addEventListener("lostpointercapture", () => {
    resizingEditorPreview = false;
    editorPreviewPointerId = undefined;
    document.body.classList.remove("is-resizing-sidebar");
  });
  editorPreviewResizer.addEventListener("dblclick", resetEditorPaneWidth);
  editorPreviewResizer.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home") return;
    event.preventDefault();

    if (event.key === "Home") {
      resetEditorPaneWidth();
      return;
    }

    const current = Number.parseFloat(
      getComputedStyle(editorSplit).getPropertyValue("--editor-pane-width")
    ) || editorSplit.clientWidth * defaultEditorPaneRatio;
    setEditorPaneWidth(current + (event.key === "ArrowRight" ? 16 : -16));
  });

  const showCodeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"></path></svg>';
  const hideCodeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M9 4v16"></path><path d="m15 9-3 3 3 3"></path></svg>';

  function setPreviewOnly(enabled: boolean): void {
    workspace.classList.toggle("preview-only", enabled);
    toggleCodeViewButton.innerHTML = enabled ? showCodeIcon : hideCodeIcon;
    toggleCodeViewButton.setAttribute("aria-pressed", String(enabled));
    const label = enabled ? "Show code editor" : "Hide code editor";
    toggleCodeViewButton.title = label;
    toggleCodeViewButton.setAttribute("aria-label", label);
    requestAnimationFrame(updatePreviewScale);
  }

  toggleCodeViewButton.addEventListener("click", () => {
    setPreviewOnly(!workspace.classList.contains("preview-only"));
  });

  previewPreviousButton.addEventListener("click", () => navigatePreview("previous"));
  previewNextButton.addEventListener("click", () => navigatePreview("next"));
  presentButton.addEventListener("click", () => void enterPresentationMode());
  presentationSettingsButton.addEventListener("click", () => {
    if (!session) return;
    if (presentationSettingsSidebar.hidden) openPresentationSettingsSidebar();
    else closePresentationSettingsSidebar();
  });
  presentationSettingsSidebar.querySelector<HTMLButtonElement>(".presentation-settings-close")!
    .addEventListener("click", closePresentationSettingsSidebar);
  overlayEditPositionFooterButton.addEventListener("click", () => setOverlayEditing(true));
  finishOverlayEditingButton.addEventListener("click", () => {
    setOverlayEditing(false);
    showMessage("Overlay position saved in the open document.", "success");
  });

  function openPresentationSettingsSidebar(): void {
    if (!session) return;
    const settings = session.document.manifest.presentation ??
      getPresentationSettings(session.document.manifest);
    session.document.manifest.presentation = settings;
    presentationSettingsSidebar.hidden = false;
    presentationSettingsButton.setAttribute("aria-expanded", "true");
    presentationSettingsButton.setAttribute("aria-label", "Close presentation settings");
    presentationSettingsButton.classList.add("is-active");
    settingsSidebarHandle?.destroy();
    presentationSettingsContent.replaceChildren();
    settingsSidebarHandle = mountPresentationSettingsSidebar(
      presentationSettingsContent,
      settings,
      {
        palette: readDocumentOverlayPalette(session.document),
        onChange: (settings) => {
          savePresentationSettings(settings, false);
          syncOverlayPositionFooter();
        },
        onContentChange: () => settingsScrollbar?.refresh(),
        getLegacyContentHtml: (overlay) => createLegacyOverlayMarkup(overlay)
      }
    );
    syncOverlayPositionFooter();
    settingsScrollbar?.destroy();
    settingsScrollbar = new PillScrollbar(presentationSettingsScroll, presentationSettingsSidebar, { axis: "vertical" });
  }

  function closePresentationSettingsSidebar(): void {
    if (overlayEditing) setOverlayEditing(false);
    presentationSettingsSidebar.hidden = true;
    presentationSettingsButton.focus({ preventScroll: true });
    presentationSettingsButton.setAttribute("aria-expanded", "false");
    presentationSettingsButton.setAttribute("aria-label", "Presentation settings");
    presentationSettingsButton.classList.remove("is-active");
    settingsScrollbar?.destroy();
    settingsScrollbar = undefined;
    settingsSidebarHandle?.destroy();
    settingsSidebarHandle = undefined;
  }

  function savePresentationSettings(settings: PresentationSettings, notify = true): void {
    if (!session) return;
    session.document.manifest.presentation = settings;
    markDirty();
    renderPresentationOverlays();
    if (notify) showMessage("Presentation settings updated.", "success");
  }

  function syncOverlayPositionFooter(): void {
    const anyOverlayEnabled = Boolean(session &&
      getPresentationSettings(session.document.manifest).overlays.some((overlay) => overlay.enabled)
    );
    overlayEditPositionFooterButton.hidden = !anyOverlayEnabled || overlayEditing;
    finishOverlayEditingButton.hidden = !overlayEditing;
    overlayPositionHint.hidden = !anyOverlayEnabled && !overlayEditing;
    presentationSettingsFooter.hidden = !anyOverlayEnabled && !overlayEditing;
  }

  function setOverlayEditing(enabled: boolean): void {
    if (!session || presentationMode) return;
    if (enabled && !session.document.manifest.presentation) {
      session.document.manifest.presentation = getPresentationSettings(session.document.manifest);
    }
    if (enabled && presentationSettingsSidebar.hidden) openPresentationSettingsSidebar();
    overlayEditing = enabled;
    overlayDragState = undefined;
    previewPanel.classList.toggle("overlay-editing", enabled);
    presentationOverlayLayer.classList.toggle("is-editing", enabled);
    overlayPositionHint.textContent = enabled
      ? "Drag an overlay to move it · use its corner to resize."
      : "Drag any enabled overlay on the slide to move it.";
    syncOverlayPositionFooter();
    previewFrame.contentWindow?.postMessage({
      type: "pmaker:set-overlay-edit-mode",
      enabled
    }, "*");
    renderPresentationOverlays();
    if (enabled) finishOverlayEditingButton.focus({ preventScroll: true });
    else overlayEditPositionFooterButton.focus({ preventScroll: true });
  }

  function renderPresentationOverlays(): void {
    presentationOverlayLayer.replaceChildren();
    if (!session?.selectedSlideId) {
      sendPresentationLayoutConstraints();
      return;
    }

    const slides = getSlides();
    const slideIndex = slides.findIndex((slide) => slide.id === session!.selectedSlideId);
    if (slideIndex < 0) {
      sendPresentationLayoutConstraints();
      return;
    }

    const overlays = getPresentationSettings(session.document.manifest).overlays;
    const overlayContext = createOverlayRuntimeContext(session.document.manifest, slides, slideIndex);
    const overlayPalette = readDocumentOverlayPalette(session.document);
    for (const overlay of overlays) {
      if (!overlay.enabled) continue;

      const element = document.createElement("div");
      element.dataset.overlayId = overlay.id;
      if (overlay.type === "slide-counter") {
        element.className = "presentation-overlay slide-counter-overlay";
        const currentNumber = String(slideIndex + 1).padStart(2, "0");
        const currentPart = document.createElement("span");
        currentPart.className = "slide-counter-current";
        currentPart.textContent = currentNumber;
        element.append(currentPart);
        if (overlay.format === "current-total") {
          const separator = document.createElement("span");
          separator.className = "slide-counter-separator";
          separator.textContent = "/";
          const totalPart = document.createElement("span");
          totalPart.className = "slide-counter-total";
          totalPart.textContent = String(slides.length).padStart(2, "0");
          element.append(separator, totalPart);
          element.setAttribute("aria-label", "Slide " + currentNumber + " of " + slides.length);
        } else {
          element.setAttribute("aria-label", "Slide " + currentNumber);
        }
      } else {
        element.className = "presentation-overlay presentation-html-overlay " + overlay.type + "-overlay";
        element.setAttribute("aria-label", "Presentation " + overlay.type + " content");
        const frame = document.createElement("iframe");
        frame.className = "presentation-overlay-html";
        frame.title = "Presentation " + overlay.type + " content";
        frame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups");
        frame.referrerPolicy = "no-referrer";
        frame.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
        frame.allowFullscreen = true;
        const markup = overlay.type === "custom"
          ? overlay.contentHtml
          : overlay.contentHtml ?? createLegacyOverlayMarkup(overlay);
        frame.srcdoc = createOverlaySrcDoc(
          resolveOverlayTemplateTokens(markup, overlayContext),
          overlay.style,
          overlayContext,
          overlayPalette
        );
        if (overlayEditing) frame.style.pointerEvents = "none";
        element.append(frame);
      }
      applyOverlayAppearance(element, overlay);
      if (overlayEditing) {
        element.classList.add("is-editing");
        element.setAttribute("role", "group");
        element.setAttribute("aria-label", "Presentation " + overlay.type + ". Drag to move; drag the bottom-right handle to resize.");
        const safeArea = document.createElement("span");
        safeArea.className = "overlay-safe-boundary";
        safeArea.style.inset = `${-overlay.safeMargin}px`;
        safeArea.setAttribute("aria-hidden", "true");
        const resizeHandle = document.createElement("span");
        resizeHandle.className = "overlay-resize-handle";
        resizeHandle.title = "Resize overlay";
        resizeHandle.setAttribute("aria-hidden", "true");
        element.append(safeArea, resizeHandle);
        bindOverlayPointerEditing(element, resizeHandle, overlay);
      }
      presentationOverlayLayer.append(element);
    }

    sendPresentationLayoutConstraints();
  }

  function applyOverlayAppearance(element: HTMLElement, overlay: PresentationOverlay): void {
    const { bounds, style } = overlay;
    const isHtmlOverlay = overlay.type !== "slide-counter";
    element.style.left = `${bounds.x * 100}%`;
    element.style.top = `${bounds.y * 100}%`;
    element.style.width = `${bounds.width * 100}%`;
    element.style.height = `${bounds.height * 100}%`;
    element.style.color = style.textColor;
    element.style.backgroundColor = isHtmlOverlay
      ? "transparent"
      : hexToRgba(style.backgroundColor, style.backgroundOpacity);
    element.style.fontFamily = style.fontFamily === "serif"
      ? "Georgia, serif"
      : style.fontFamily === "monospace"
        ? "ui-monospace, SFMono-Regular, Menlo, monospace"
        : "Inter, ui-sans-serif, system-ui, sans-serif";
    element.style.fontSize = `${style.fontSize}px`;
    element.style.fontWeight = String(style.fontWeight);
    element.style.textAlign = style.textAlign;
    element.style.justifyContent = style.textAlign === "left"
      ? "start"
      : style.textAlign === "right"
        ? "end"
        : "center";
    element.style.padding = isHtmlOverlay ? "0" : `${style.padding}px`;
    element.style.border = isHtmlOverlay ? "0" : `${style.borderWidth}px solid ${style.borderColor}`;
    element.style.borderRadius = isHtmlOverlay ? "0" : `${style.borderRadius}px`;
    element.style.boxShadow = !isHtmlOverlay && style.shadow ? "0 4px 16px rgba(0,0,0,.2)" : "none";
  }

  function getOverlayLogoDataUrl(path: string): string | undefined {
    const asset = session?.document.files.find((file) => file.path === path);
    if (!asset) return undefined;
    const extension = path.slice(path.lastIndexOf(".")).toLowerCase();
    const mimeTypes: Record<string, string> = {
      ".avif": "image/avif", ".gif": "image/gif", ".jpeg": "image/jpeg",
      ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml",
      ".webp": "image/webp"
    };
    const mime = mimeTypes[extension];
    if (!mime) return undefined;
    let binary = "";
    const chunkSize = 0x8000;
    for (let offset = 0; offset < asset.data.length; offset += chunkSize) {
      const chunk = asset.data.subarray(offset, Math.min(offset + chunkSize, asset.data.length));
      binary += String.fromCharCode(...chunk);
    }
    return "data:" + mime + ";base64," + btoa(binary);
  }

  function escapeOverlayMarkup(value: string): string {
    return escapeOverlayText(value);
  }

  function createLegacyOverlayMarkup(overlay: HeaderFooterOverlay): string {
    const logoUrl = overlay.logo ? getOverlayLogoDataUrl(overlay.logo) : undefined;
    const logoMarkup = logoUrl
      ? '<img src="' + logoUrl + '" alt="" style="width:' + (overlay.logoSize ?? 32) +
        'px;height:' + (overlay.logoSize ?? 32) + 'px;object-fit:contain">'
      : "";
    const textMarkup = "<span>" + escapeOverlayMarkup(overlay.text ?? "") + "</span>";
    const logoOnRight = overlay.logoOnRight ?? overlay.layout === "logo-right";
    const content = logoOnRight ? textMarkup + logoMarkup : logoMarkup + textMarkup;
    const justify = Math.max(0, Math.min(100, overlay.justify ?? 50));
    return '<div style="position:absolute;left:' + justify + '%;top:50%;transform:translate(-' +
      justify + '%, -50%);display:flex;align-items:center;gap:12px;max-width:100%;' +
      'font-family:system-ui,sans-serif;font-size:' + overlay.style.fontSize +
      'px;font-weight:' + overlay.style.fontWeight + ';color:var(--pmaker-text);white-space:nowrap">' +
      content + "</div>";
  }

  interface OverlayRuntimeContext {
    deck: { title: string };
    chapter: { current: number; total: number; title: string };
    slide: { current: number; total: number; progress: number; title: string };
  }

  function createOverlayRuntimeContext(
    manifest: DeckManifest,
    slides: SlideReference[],
    slideIndex: number
  ): OverlayRuntimeContext {
    const slide = slides[slideIndex]!;
    const chapterIndex = manifest.chapters.findIndex((chapter) =>
      chapter.slides.some((candidate) => candidate.id === slide.id)
    );
    const chapter = chapterIndex >= 0 ? manifest.chapters[chapterIndex] : undefined;
    return {
      deck: { title: manifest.title },
      chapter: {
        current: chapterIndex + 1,
        total: manifest.chapters.length,
        title: chapter?.title ?? ""
      },
      slide: {
        current: slideIndex + 1,
        total: slides.length,
        progress: Math.round(((slideIndex + 1) / Math.max(1, slides.length)) * 100),
        title: slide.title ?? ("Slide " + (slideIndex + 1))
      }
    };
  }

  function escapeOverlayText(value: string): string {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function resolveOverlayTemplateTokens(markup: string, context: OverlayRuntimeContext): string {
    const values: Record<string, string> = {
      "{{pmaker.deck.title}}": context.deck.title,
      "{{pmaker.chapter.current}}": String(context.chapter.current),
      "{{pmaker.chapter.total}}": String(context.chapter.total),
      "{{pmaker.chapter.title}}": context.chapter.title,
      "{{pmaker.slide.current}}": String(context.slide.current),
      "{{pmaker.slide.total}}": String(context.slide.total),
      "{{pmaker.slide.progress}}": String(context.slide.progress),
      "{{pmaker.slide.title}}": context.slide.title
    };
    let resolved = markup;
    for (const [token, value] of Object.entries(values)) {
      resolved = resolved.split(token).join(escapeOverlayText(value));
    }
    return resolved;
  }

  function createOverlaySrcDoc(
    markup: string,
    style: PresentationOverlay["style"],
    context: OverlayRuntimeContext,
    palette: DocumentOverlayPalette
  ): string {
    const fontFamily = style.fontFamily === "serif"
      ? "Georgia,serif"
      : style.fontFamily === "monospace"
        ? "ui-monospace,SFMono-Regular,Menlo,monospace"
        : "Inter,ui-sans-serif,system-ui,sans-serif";
    const runtimeJson = JSON.stringify(context).replace(/</g, "\\u003c");
    const runtimeScript = "<script>window.pmaker = Object.freeze(" + runtimeJson + ");</script>";
    const rootVariables = ":root{--pmaker-text:" + style.textColor +
      ";--pmaker-accent:" + palette.accent +
      ";--pmaker-accent2:" + palette.accent2 +
      ";--pmaker-accent3:" + palette.accent3 +
      ";--pmaker-foreground:" + palette.foreground +
      ";--pmaker-surface:" + palette.surface +
      ";--pmaker-background:" + palette.background + "}";
    return '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<style>' + rootVariables +
      '*,*::before,*::after{box-sizing:border-box}' +
      'html,body{width:100%;height:100%;min-height:100%;margin:0;padding:0;overflow:hidden;background:transparent}' +
      'body{position:relative;color:var(--pmaker-text);font-family:' + fontFamily + ';font-size:' +
      style.fontSize + 'px;font-weight:' + style.fontWeight + '}' +
      'img,svg,video,iframe{max-width:100%;border:0}</style></head><body>' +
      runtimeScript + markup + '</body></html>';
  }

  function bindOverlayPointerEditing(
    element: HTMLElement,
    resizeHandle: HTMLElement,
    overlay: PresentationOverlay
  ): void {
    const begin = (event: PointerEvent, mode: "move" | "resize"): void => {
      if (!overlayEditing || event.button !== 0 || !event.isPrimary) return;
      const layerRect = presentationOverlayLayer.getBoundingClientRect();
      const slideWidth = session!.document.manifest.slideSize.width;
      const slideHeight = session!.document.manifest.slideSize.height;
      const scaleX = layerRect.width / slideWidth;
      const scaleY = layerRect.height / slideHeight;
      if (scaleX <= 0 || scaleY <= 0) return;

      overlayDragState = {
        pointerId: event.pointerId,
        overlay,
        element,
        mode,
        startX: event.clientX,
        startY: event.clientY,
        layerWidth: layerRect.width,
        layerHeight: layerRect.height,
        startBounds: { ...overlay.bounds },
        changed: false
      };
      element.setPointerCapture(event.pointerId);
      element.classList.add("is-dragging");
      event.preventDefault();
      event.stopPropagation();
    };

    element.addEventListener("pointerdown", (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(".overlay-resize-handle")) return;
      begin(event, "move");
    });
    resizeHandle.addEventListener("pointerdown", (event: PointerEvent) => {
      begin(event, "resize");
    });

    element.addEventListener("pointermove", (event: PointerEvent) => {
      const state = overlayDragState;
      if (!state || state.pointerId !== event.pointerId || state.element !== element) return;

      const deltaX = (event.clientX - state.startX) / state.layerWidth;
      const deltaY = (event.clientY - state.startY) / state.layerHeight;
      const start = state.startBounds;
      const slideWidth = session!.document.manifest.slideSize.width;
      const slideHeight = session!.document.manifest.slideSize.height;
      const minimumWidth = 52 / slideWidth;
      const minimumHeight = 30 / slideHeight;

      if (state.mode === "move") {
        let x = clampUnit(start.x + deltaX, 0, 1 - start.width);
        let y = clampUnit(start.y + deltaY, 0, 1 - start.height);
        x = snapToAnchor(x, [0, (1 - start.width) / 2, 1 - start.width], 10 / state.layerWidth);
        y = snapToAnchor(y, [0, (1 - start.height) / 2, 1 - start.height], 10 / state.layerHeight);
        overlay.bounds.x = clampUnit(x, 0, 1 - start.width);
        overlay.bounds.y = clampUnit(y, 0, 1 - start.height);
      } else {
        const maxWidth = 1 - start.x;
        const maxHeight = 1 - start.y;
        overlay.bounds.width = clampUnit(
          start.width + deltaX,
          Math.min(minimumWidth, maxWidth),
          maxWidth
        );
        overlay.bounds.height = clampUnit(
          start.height + deltaY,
          Math.min(minimumHeight, maxHeight),
          maxHeight
        );
      }

      if (Math.abs(deltaX) > 0.0001 || Math.abs(deltaY) > 0.0001) {
        state.changed = true;
      }
      applyOverlayAppearance(element, overlay);
      event.preventDefault();
    });

    const finish = (event: PointerEvent): void => {
      const state = overlayDragState;
      if (!state || state.pointerId !== event.pointerId || state.element !== element) return;
      overlayDragState = undefined;
      element.classList.remove("is-dragging");
      if (state.changed) {
        markDirty();
        sendPresentationLayoutConstraints();
      }
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
    };
    element.addEventListener("pointerup", finish);
    element.addEventListener("pointercancel", finish);
    element.addEventListener("lostpointercapture", finish);
  }

  function sendPresentationLayoutConstraints(): void {
    if (!session) return;
    previewFrame.contentWindow?.postMessage({
      type: "pmaker:presentation-layout-constraints",
      constraints: getPresentationLayoutConstraints(session.document.manifest)
    }, "*");
  }

  function setPresentationMode(enabled: boolean): void {
    if (presentationMode === enabled) return;
    presentationMode = enabled;
    appShell.classList.toggle(
      "presentation-mode-fallback",
      enabled && document.fullscreenElement !== previewPanel
    );
    presentButton.setAttribute("aria-pressed", String(enabled));

    if (presentationHintTimer !== undefined) window.clearTimeout(presentationHintTimer);
    presentationHintTimer = undefined;
    presentationHint.hidden = !enabled;

    previewFrame.contentWindow?.postMessage({
      type: "pmaker:set-presentation-mode",
      enabled
    }, "*");

    if (enabled) {
      presentationHintTimer = window.setTimeout(() => {
        presentationHint.hidden = true;
        presentationHintTimer = undefined;
      }, 2600);
      requestAnimationFrame(() => {
        updatePreviewScale();
        previewFrame.focus();
      });
    } else {
      appShell.classList.remove("presentation-mode-fallback");
      requestAnimationFrame(updatePreviewScale);
      presentButton.focus({ preventScroll: true });
    }
  }

  async function enterPresentationMode(): Promise<void> {
    if (!session?.selectedSlideId || presentationMode) return;
    if (overlayEditing) setOverlayEditing(false);

    if (typeof previewPanel.requestFullscreen === "function") {
      try {
        await previewPanel.requestFullscreen({ navigationUI: "hide" });
      } catch {
        // Fall back to an in-app full-window presentation surface.
      }
    }

    if (document.fullscreenElement !== previewPanel) {
      appShell.classList.add("presentation-mode-fallback");
    }
    setPresentationMode(true);
  }

  function exitPresentationMode(): void {
    if (!presentationMode) return;
    const wasFullscreen = document.fullscreenElement === previewPanel;
    appShell.classList.remove("presentation-mode-fallback");
    setPresentationMode(false);
    if (wasFullscreen && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {
        // The app has already restored its editor layout.
      });
    }
  }

  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement === previewPanel) {
      setPresentationMode(true);
    } else if (presentationMode && !appShell.classList.contains("presentation-mode-fallback")) {
      setPresentationMode(false);
    }
  });

  function getSlides(): SlideReference[] {
    return session?.document.manifest.chapters.flatMap((chapter) => chapter.slides) ?? [];
  }

  function updatePreviewNavigation(): void {
    const slides = getSlides();
    const slideIndex = session?.selectedSlideId
      ? slides.findIndex((slide) => slide.id === session!.selectedSlideId)
      : -1;
    const hasSlide = slideIndex >= 0;
    const currentStep = Math.max(0, Math.min(previewBuild - 1, previewTotalBuilds - 1));
    const totalSteps = Math.max(0, previewTotalBuilds - 1);

    previewSlidePosition.textContent = hasSlide
      ? "Slide " + String(slideIndex + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0")
      : "Slide — / —";
    previewStepPosition.textContent = "Step " + currentStep + " / " + totalSteps;

    const navigationReady = hasSlide && previewStateReady;
    previewPreviousButton.disabled = !navigationReady ||
      (slideIndex === 0 && previewBuild <= 1);
    previewNextButton.disabled = !navigationReady ||
      (slideIndex === slides.length - 1 && previewBuild >= previewTotalBuilds);
  }

  function sendPreviewBuild(build: number): void {
    previewFrame.contentWindow?.postMessage({ slideui: "setBuild", build }, "*");
  }

  function navigatePreview(direction: "previous" | "next"): void {
    if (!session || !session.selectedSlideId || !previewStateReady) return;

    if (direction === "next") {
      if (previewBuild < previewTotalBuilds) {
        previewBuild += 1;
        updatePreviewNavigation();
        sendPreviewBuild(previewBuild);
        return;
      }

      const slides = getSlides();
      const currentIndex = slides.findIndex((slide) => slide.id === session!.selectedSlideId);
      const nextSlide = slides[currentIndex + 1];
      if (nextSlide) selectSlide(nextSlide.id);
      return;
    }

    if (previewBuild > 1) {
      previewBuild -= 1;
      updatePreviewNavigation();
      sendPreviewBuild(previewBuild);
      return;
    }

    const slides = getSlides();
    const currentIndex = slides.findIndex((slide) => slide.id === session!.selectedSlideId);
    const previousSlide = slides[currentIndex - 1];
    if (previousSlide) selectSlide(previousSlide.id, true);
  }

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
      let diagnostics: PmakerSaveDiagnostics;
      if (!session.fileHandle) {
        const exported = await exportPmakerCopy(
          fileAccess,
          codec,
          session.document,
          session.fileName
        );
        session.fileHandle = exported.fileHandle;
        session.fileName = exported.fileHandle.name;
        diagnostics = exported.diagnostics;
      } else {
        diagnostics = await savePmakerDocument(codec, session.fileHandle, session.document);
      }

      session.dirty = false;
      refreshDocumentStatus();
      showMessage(
        `Saved ${session.fileName} · ${formatBytes(diagnostics.archiveSizeBytes)} · ZIP ${formatDuration(diagnostics.encodeDurationMs)} · perm ${formatDuration(diagnostics.write.permissionDurationMs)} · open ${formatDuration(diagnostics.write.openStreamDurationMs)} · data ${formatDuration(diagnostics.write.writeDataDurationMs)} · commit ${formatDuration(diagnostics.write.commitDurationMs)}`,
        "success"
      );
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
      const exported = await exportPmakerCopy(
        fileAccess,
        codec,
        session.document,
        session.fileName.replace(/\.pmaker$/i, " copy.pmaker")
      );
      const { diagnostics } = exported;
      showMessage(
        `Exported copy: ${exported.fileHandle.name} · ${formatBytes(diagnostics.archiveSizeBytes)} · ZIP ${formatDuration(diagnostics.encodeDurationMs)} · perm ${formatDuration(diagnostics.write.permissionDurationMs)} · open ${formatDuration(diagnostics.write.openStreamDurationMs)} · data ${formatDuration(diagnostics.write.writeDataDurationMs)} · commit ${formatDuration(diagnostics.write.commitDurationMs)}`,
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

    welcomePanel.hidden = true;
    workspace.hidden = false;
    titleDisplay.disabled = false;
    titleDisplay.hidden = false;
    titleDisplay.textContent = session.document.manifest.title;
    titleInput.hidden = true;
    titleInput.value = session.document.manifest.title;

    saveButton.disabled = false;
    exportButton.disabled = false;
    toggleCodeViewButton.disabled = false;
    presentationSettingsButton.disabled = false;
    setPreviewOnly(true);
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

    const previousList = explorer.querySelector<HTMLElement>(".explorer-list");
    const previousScrollTop = previousList?.scrollTop ?? 0;
    const previousScrollLeft = previousList?.scrollLeft ?? 0;
    explorerScrollbar?.destroy();
    explorerScrollbar = undefined;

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
        onDeleteChapter: (chapterId) => {
          const chapter = session!.document.manifest.chapters
            .find((item) => item.id === chapterId);
          if (!chapter) return;

          const slideCount = chapter.slides.length;
          const confirmation = [
            `Delete "${chapter.title}"?`,
            "",
            slideCount > 0
              ? `This will also delete all ${slideCount} slide${slideCount === 1 ? "" : "s"} in this chapter and remove their HTML source files from the open document.`
              : "This chapter is empty and will be removed.",
            "",
            "This action cannot be undone: Ctrl+Z will not restore the chapter or its slides.",
            "",
            "The deletion changes the open document immediately, but the .pmaker file is only updated when you save. Cancel if you are not completely sure, or postpone saving until you are certain."
          ].join("\n");
          if (!window.confirm(confirmation)) return;

          const previousOrder = session!.document.manifest.chapters
            .flatMap((item) => item.slides);
          const selectedIndex = previousOrder.findIndex(
            (slide) => slide.id === session!.selectedSlideId
          );
          const selectionWillBeDeleted = chapter.slides.some(
            (slide) => slide.id === session!.selectedSlideId
          );

          deleteChapter(session!.document, chapterId);
          markDirty();

          if (selectionWillBeDeleted) {
            const remaining = session!.document.manifest.chapters
              .flatMap((item) => item.slides);
            const next = remaining[
              Math.min(Math.max(0, selectedIndex), remaining.length - 1)
            ];
            if (next) {
              selectSlide(next.id);
            } else {
              renderExplorer();
              showEmptyEditor();
            }
          } else {
            renderExplorer();
          }

          showMessage(
            slideCount > 0
              ? `Chapter and ${slideCount} slide${slideCount === 1 ? "" : "s"} deleted.`
              : "Chapter deleted.",
            "success"
          );
        },
        onSelectSlide: (slideId) => selectSlide(slideId),
        onRenameSlide: (slideId, title) => {
          renameSlide(session!.document.manifest, slideId, title);
          markDirty();
          renderExplorer();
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
          const confirmation = [
            `Delete "${title}"?`,
            "",
            "This action cannot be undone: Ctrl+Z will not restore a deleted slide.",
            "",
            "The deletion changes the open document immediately, but the .pmaker file is only updated when you save. Cancel if you are not completely sure, or postpone saving until you are certain."
          ].join("\n");
          if (!window.confirm(confirmation)) return;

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

    const updatedList = explorer.querySelector<HTMLElement>(".explorer-list");
    if (updatedList) {
      updatedList.scrollTop = previousScrollTop;
      updatedList.scrollLeft = previousScrollLeft;
      explorerScrollbar = new PillScrollbar(updatedList, explorer, { axis: "vertical" });
    }
    renderPresentationOverlays();
  }

  function selectSlide(slideId: string, revealFinal = false): void {
    if (!session) return;

    const slide = findSlide(session.document.manifest, slideId);
    if (!slide) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) {
      showError(new Error(`The document is missing slide source: ${slide.file}.`));
      return;
    }

    if (previewStateTimer !== undefined) window.clearTimeout(previewStateTimer);
    previewStateTimer = undefined;
    previewBuild = 1;
    previewTotalBuilds = 1;
    previewStateReady = false;
    pendingPreviewBuild = revealFinal ? "end" : undefined;

    session.selectedSlideId = slideId;
    presentButton.disabled = false;
    editor.value = new TextDecoder().decode(file.data);
    editor.scrollTop = 0;
    editorGutter.style.transform = "translateY(0)";
    editor.disabled = false;


    updateEditorMetadata();
    renderExplorer();
    renderPreview();
    updateCursorPosition();
    updatePreviewNavigation();
  }

  function showEmptyEditor(): void {
    if (!session) return;
    if (overlayEditing) {
      overlayEditing = false;
      previewPanel.classList.remove("overlay-editing");
      presentationOverlayLayer.classList.remove("is-editing");
      finishOverlayEditingButton.hidden = true;
      overlayEditPositionFooterButton.hidden = false;
      previewFrame.contentWindow?.postMessage({
        type: "pmaker:set-overlay-edit-mode",
        enabled: false
      }, "*");
    }

    if (previewStateTimer !== undefined) window.clearTimeout(previewStateTimer);
    previewStateTimer = undefined;
    previewBuild = 1;
    previewTotalBuilds = 1;
    previewStateReady = false;
    pendingPreviewBuild = undefined;
    session.selectedSlideId = undefined;
    presentButton.disabled = true;
    editor.value = "";
    editor.disabled = true;
    editorGutter.textContent = "";
    cursorPosition.textContent = "Ln 1, Col 1";
    previewRevision += 1;
    previewFrame.srcdoc = "";
    renderPresentationOverlays();
    updatePreviewScale();
    updatePreviewNavigation();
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

  function updateSource(refreshPreview = true): void {
    if (!session?.selectedSlideId) return;

    const slide = findSlide(session.document.manifest, session.selectedSlideId);
    if (!slide) return;

    const file = session.document.files.find((entry) => entry.path === slide.file);
    if (!file) return;

    file.data = new TextEncoder().encode(editor.value);
    markDirty();
    updateEditorMetadata();
    if (refreshPreview) schedulePreview();
  }

  function updateEditorMetadata(): void {
    const lineTotal = Math.max(1, editor.value.split("\n").length);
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
    previewTimer = window.setTimeout(renderPreview, 220);
  }

  function renderPreview(): void {
    if (!session?.selectedSlideId) {
      previewRevision += 1;
      previewFrame.srcdoc = "";
      return;
    }

    const slide = findSlide(session.document.manifest, session.selectedSlideId);
    if (!slide) return;

    previewRevision += 1;
    previewFrame.srcdoc = createSlidePreviewSrcDoc(
      session.document,
      slide.file,
      editor.value,
      slide.id,
      previewRevision
    );
    updatePreviewScale();
  }

  function handlePreviewMessage(event: MessageEvent<unknown>): void {
    if (
      !session ||
      event.source !== previewFrame.contentWindow ||
      event.origin !== "null"
    ) {
      return;
    }

    if (typeof event.data !== "object" || event.data === null) return;
    const request = event.data as Record<string, unknown>;

    if (request["slideui"] === "build-state") {
      const build = request["build"];
      const totalBuilds = request["totalBuilds"];
      if (
        typeof build !== "number" ||
        !Number.isInteger(build) ||
        typeof totalBuilds !== "number" ||
        !Number.isInteger(totalBuilds) ||
        totalBuilds < 1
      ) {
        return;
      }

      previewStateReady = true;
      previewBuild = Math.max(1, Math.min(build, totalBuilds));
      previewTotalBuilds = totalBuilds;

      if (pendingPreviewBuild === "end") {
        pendingPreviewBuild = undefined;
        if (previewBuild < previewTotalBuilds) {
          previewBuild = previewTotalBuilds;
          sendPreviewBuild(previewBuild);
          return;
        }
      }

      updatePreviewNavigation();
      return;
    }

    if (request["type"] === "pmaker:preview-navigation") {
      if (
        request["slideId"] !== session.selectedSlideId ||
        request["revision"] !== previewRevision ||
        (request["direction"] !== "previous" && request["direction"] !== "next")
      ) {
        return;
      }
      navigatePreview(request["direction"]);
      return;
    }

    if (request["type"] === "pmaker:exit-presentation") {
      if (
        presentationMode &&
        request["slideId"] === session.selectedSlideId &&
        request["revision"] === previewRevision
      ) {
        exitPresentationMode();
      }
      return;
    }

    const elementIndex = request["elementIndex"];
    const editedHtml = request["html"];

    if (
      request["type"] !== "pmaker:inline-text-edit" ||
      request["slideId"] !== session.selectedSlideId ||
      request["revision"] !== previewRevision ||
      typeof elementIndex !== "number" ||
      !Number.isInteger(elementIndex) ||
      typeof editedHtml !== "string"
    ) {
      return;
    }

    const updatedSource = applyPreviewTextEdit(editor.value, elementIndex, editedHtml);
    if (updatedSource === undefined || updatedSource === editor.value) return;

    editor.value = updatedSource;
    // The iframe already contains the committed text. Avoid reloading it so
    // the user can continue editing other text elements in the same preview.
    updateSource(false);
  }

  function updatePreviewScale(): void {
    const slideWidth = session?.document.manifest.slideSize.width ?? 1280;
    const slideHeight = session?.document.manifest.slideSize.height ?? 720;
    previewStage.style.aspectRatio = `${slideWidth} / ${slideHeight}`;
    previewStage.style.setProperty("--slide-aspect-ratio", String(slideWidth / slideHeight));

    const availableWidth = previewStage.clientWidth;
    const availableHeight = previewStage.clientHeight;
    if (availableWidth <= 0 || availableHeight <= 0) return;

    const scale = Math.min(availableWidth / slideWidth, availableHeight / slideHeight);
    previewFrame.style.transform = `scale(${scale})`;
    previewFrame.style.width = `${slideWidth}px`;
    previewFrame.style.height = `${slideHeight}px`;
    presentationOverlayLayer.style.transform = `scale(${scale})`;
    presentationOverlayLayer.style.width = `${slideWidth}px`;
    presentationOverlayLayer.style.height = `${slideHeight}px`;
  }

  function setBusy(busy: boolean): void {
    newButton.disabled = busy || !support.supported;
    welcomeNewButton.disabled = busy || !support.supported;
    openButton.disabled = busy || !support.supported;
    welcomeOpenButton.disabled = busy || !support.supported;
    saveButton.disabled = busy || !session || !support.supported;
    exportButton.disabled = busy || !session || !support.supported;
    toggleCodeViewButton.disabled = busy || !session;
    presentButton.disabled = busy || !session?.selectedSlideId;
    presentationSettingsButton.disabled = busy || !session;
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


  newButton.addEventListener("click", createNew);
  welcomeNewButton.addEventListener("click", createNew);
  openButton.addEventListener("click", () => void openDocument());
  welcomeOpenButton.addEventListener("click", () => void openDocument());
  saveButton.addEventListener("click", () => void saveDocument());
  exportButton.addEventListener("click", () => void exportCopy());


  editor.addEventListener("input", () => {
    updateSource();
    editorVerticalScrollbar.refresh();
    editorHorizontalScrollbar.refresh();
  });
  window.addEventListener("message", handlePreviewMessage);
  previewFrame.addEventListener("load", () => {
    if (previewStateTimer !== undefined) window.clearTimeout(previewStateTimer);
    previewFrame.contentWindow?.postMessage({ slideui: "queryState" }, "*");
    if (presentationMode) {
      previewFrame.contentWindow?.postMessage({
        type: "pmaker:set-presentation-mode",
        enabled: true
      }, "*");
    }
    if (overlayEditing) {
      previewFrame.contentWindow?.postMessage({
        type: "pmaker:set-overlay-edit-mode",
        enabled: true
      }, "*");
    }
    sendPresentationLayoutConstraints();
    previewStateTimer = window.setTimeout(() => {
      if (previewStateReady) return;
      previewStateReady = true;
      previewBuild = 1;
      previewTotalBuilds = 1;
      pendingPreviewBuild = undefined;
      updatePreviewNavigation();
    }, 450);
  });

  window.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && overlayEditing) {
      event.preventDefault();
      setOverlayEditing(false);
      return;
    }
    if (event.key === "Escape" && presentationMode) {
      event.preventDefault();
      exitPresentationMode();
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (!session || overlayEditing) return;

    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("input, textarea, select, [contenteditable='true'], .html-editor, .studio-sidebar")
    ) {
      return;
    }

    const previewHasFocus = target === document.body ||
      target === document.documentElement ||
      target === previewFrame ||
      (target instanceof Element && target.closest(".preview-panel"));
    if (!previewHasFocus) return;

    event.preventDefault();
    navigatePreview(event.key === "ArrowRight" ? "next" : "previous");
  });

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

function hexToRgba(hex: string, opacity: number): string {
  const value = hex.replace("#", "");
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${Math.max(0, Math.min(1, opacity))})`;
}

function clampUnit(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function readDocumentOverlayPalette(document: PmakerDocument): DocumentOverlayPalette {
  const fallback: DocumentOverlayPalette = {
    background: "#F8F7F4", foreground: "#16202E", surface: "#FFFFFF",
    accent: "#1E3A8A", accent2: "#D9534F", accent3: "#D97706"
  };
  const path = document.manifest.theme;
  const file = path ? document.files.find((entry) => entry.path === path) : undefined;
  if (!file) return fallback;
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(file.data));
    if (typeof value !== "object" || value === null || Array.isArray(value)) return fallback;
    const record = value as Record<string, unknown>;
    const color = (key: string, defaultValue: string): string => {
      const candidate = record[key];
      return typeof candidate === "string" && /^#[0-9a-fA-F]{6}$/.test(candidate)
        ? candidate
        : defaultValue;
    };
    return {
      background: color("bg", fallback.background),
      foreground: color("fg", fallback.foreground),
      surface: color("card", fallback.surface),
      accent: color("accent", fallback.accent),
      accent2: color("accent2", fallback.accent2),
      accent3: color("accent3", fallback.accent3)
    };
  } catch {
    return fallback;
  }
}

function snapToAnchor(value: number, anchors: number[], threshold: number): number {
  const match = anchors.find((anchor) => Math.abs(anchor - value) <= threshold);
  return match ?? value;
}

function formatDuration(durationMs: number): string {
  return durationMs < 1 ? "<1 ms" : `${durationMs.toFixed(durationMs < 10 ? 1 : 0)} ms`;
}

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function requireElement<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing application element: ${selector}.`);
  return element;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

