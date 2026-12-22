/** Styles of the presenter view window (see presenter.js). */
export const presenterStyles = `
html, body { margin: 0; height: 100%; background: #111318; color: #e9ebef; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
body { display: flex; flex-direction: column; overflow: hidden; }
button { font: inherit; }
.pv-header { display: flex; align-items: center; gap: 18px; padding: 12px 20px; border-bottom: 1px solid #262a33; background: #171a20; font-size: 14px; }
.pv-title { overflow: hidden; max-width: 26vw; color: #9aa1ad; text-overflow: ellipsis; white-space: nowrap; }
.pv-position { overflow: hidden; font-weight: 700; text-overflow: ellipsis; white-space: pre; }
.pv-step { color: #9aa1ad; font-variant-numeric: tabular-nums; }
.pv-presenter { display: flex; align-items: center; gap: 7px; font-weight: 600; }
.pv-presenter-dot { width: 10px; height: 10px; border-radius: 50%; }
.pv-spacer { flex: 1; }
.pv-clock { color: #9aa1ad; font-size: 15px; font-variant-numeric: tabular-nums; }
.pv-timer { display: flex; align-items: center; gap: 8px; }
.pv-timer-value { min-width: 64px; font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; text-align: right; }
.pv-timer.is-running .pv-timer-value { color: #4ade80; }
.pv-main { display: grid; flex: 1; grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); gap: 20px; min-height: 0; padding: 18px 20px; }
.pv-current, .pv-side { display: flex; flex-direction: column; gap: 10px; min-height: 0; }
.pv-label { color: #9aa1ad; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.pv-screen { position: relative; flex: 0 0 auto; overflow: hidden; border-radius: 8px; background: #fff; box-shadow: 0 8px 30px rgba(0, 0, 0, .4); }
.pv-screen iframe, .pv-overlays { position: absolute; left: 0; top: 0; border: 0; transform-origin: top left; }
.pv-overlays { pointer-events: none; }
.pv-current .pv-screen { width: min(100%, calc((100vh - 200px) * var(--pv-ratio, 1.7778))); }
.pv-side .pv-screen { width: 100%; }
.pv-screen.is-laser { cursor: crosshair; }
.pv-screen.is-laser iframe { pointer-events: none; }
.pv-laser { position: absolute; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; background: #ff3b30; box-shadow: 0 0 14px 4px rgba(255, 59, 48, .5); pointer-events: none; }
.pv-laser[hidden], .pv-end[hidden], .pv-grid[hidden], .pv-goto[hidden], iframe[hidden], .pv-overlays[hidden] { display: none; }
.pv-end { position: absolute; inset: 0; display: grid; place-items: center; background: #1d2027; color: #9aa1ad; font-size: 16px; }
.pv-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pv-button { min-height: 36px; padding: 0 14px; border: 1px solid #343944; border-radius: 8px; background: #1f232b; color: #e9ebef; font-size: 14px; font-weight: 600; cursor: pointer; }
.pv-button:hover:not(:disabled) { background: #2a2f39; }
.pv-button:disabled { opacity: .4; cursor: default; }
.pv-button-primary { border-color: #15803d; background: #16a34a; color: #fff; min-width: 72px; }
.pv-button-primary:hover:not(:disabled) { background: #15803d; }
.pv-button-quiet { min-height: 30px; padding: 0 10px; font-size: 12px; }
.pv-button.is-active { border-color: #ff3b30; color: #ff6b62; }
.pv-hint { color: #9aa1ad; font-size: 12px; }
.pv-notes-head { display: flex; align-items: center; gap: 6px; margin-top: 6px; }
.pv-notes { flex: 1; min-height: 80px; overflow: auto; padding: 14px 16px; border-radius: 8px; background: #1a1d23; font-size: 22px; line-height: 1.5; white-space: pre-wrap; }
.pv-notes.is-empty { color: #6b7280; font-style: italic; }
.pv-grid { position: fixed; inset: 0; z-index: 5; overflow: auto; padding: 24px; background: rgba(11, 13, 16, .96); }
.pv-grid-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
.pv-grid-item { display: grid; gap: 6px; padding: 0; border: 0; background: none; color: #d9dce2; font-size: 12px; font-weight: 600; text-align: left; cursor: pointer; }
.pv-grid-screen { position: relative; display: block; overflow: hidden; border-radius: 6px; background: #fff; outline: 2px solid transparent; outline-offset: 3px; }
.pv-grid-screen iframe { position: absolute; left: 0; top: 0; border: 0; transform-origin: top left; pointer-events: none; }
.pv-grid-caption { overflow: hidden; text-overflow: ellipsis; white-space: pre; }
.pv-grid-item:hover .pv-grid-screen { outline-color: rgba(255, 255, 255, .5); }
.pv-grid-item.is-current .pv-grid-screen { outline-color: #4ade80; }
.pv-goto { position: fixed; left: 50%; top: 16px; z-index: 6; padding: 8px 14px; border-radius: 9px; background: #262a33; color: #fff; font-weight: 700; transform: translateX(-50%); }
.pm-overlay { position: absolute; display: flex; box-sizing: border-box; align-items: center; overflow: hidden; line-height: 1; white-space: nowrap; }
`;
