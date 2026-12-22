/** Styles of the standalone HTML player (see player.js). */
export const playerStyles = `
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #0b0d10; }
body { font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
#pm-stage { position: absolute; left: 50%; top: 50%; overflow: hidden; background: #fff; transform-origin: center; box-shadow: 0 10px 40px rgba(0, 0, 0, .45); }
#pm-frame { display: block; width: 100%; height: 100%; border: 0; background: #fff; transition: opacity .16s ease; }
#pm-frame.is-loading { opacity: 0; }
#pm-overlays { position: absolute; inset: 0; pointer-events: none; }
.pm-overlay { position: absolute; display: flex; box-sizing: border-box; align-items: center; overflow: hidden; line-height: 1; white-space: nowrap; user-select: none; }
.pm-counter { gap: .22em; font-variant-numeric: tabular-nums; }
.pm-counter-current { flex: 0 0 auto; line-height: 1; }
.pm-counter-separator { flex: 0 0 auto; font-size: .68em; font-weight: 500; opacity: .48; }
.pm-counter-total { flex: 0 0 auto; font-size: .72em; font-weight: 500; opacity: .58; }
#pm-controls { position: fixed; left: 50%; bottom: 18px; z-index: 2; display: flex; align-items: center; gap: 4px; padding: 5px; border-radius: 999px; background: rgba(20, 22, 26, .78); color: #f4f5f7; transform: translateX(-50%); backdrop-filter: blur(10px); box-shadow: 0 6px 24px rgba(0, 0, 0, .35); transition: opacity .2s ease; }
#pm-controls button { display: grid; place-items: center; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 999px; background: transparent; color: inherit; cursor: pointer; }
#pm-controls button:hover:not(:disabled), #pm-controls button:focus-visible { background: rgba(255, 255, 255, .14); outline: none; }
#pm-controls button:disabled { opacity: .35; cursor: default; }
#pm-controls svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
#pm-position { min-width: 72px; padding: 0 6px; font-size: 13px; font-variant-numeric: tabular-nums; text-align: center; white-space: pre; }
body.is-cinema { background: #000; }
body.is-cinema #pm-controls, body.is-cinema #pm-overlays { display: none; }
body.is-idle { cursor: none; }
body.is-idle #pm-controls { opacity: 0; pointer-events: none; }
#pm-laser { position: absolute; z-index: 5; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%; background: radial-gradient(circle, #ff3b30 0 38%, rgba(255, 59, 48, .45) 39% 62%, rgba(255, 59, 48, 0) 63%); box-shadow: 0 0 18px 6px rgba(255, 59, 48, .45); pointer-events: none; }
#pm-grid { position: fixed; inset: 0; z-index: 10; overflow: auto; padding: 28px; background: rgba(11, 13, 16, .94); }
#pm-grid[hidden], #pm-goto[hidden], #pm-laser[hidden] { display: none; }
.pm-grid-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 18px; max-width: 1500px; margin: 0 auto; }
.pm-grid-item { display: grid; gap: 7px; padding: 0; border: 0; background: none; color: #d9dce2; font: 600 12px/1.3 Inter, ui-sans-serif, system-ui, sans-serif; text-align: left; cursor: pointer; }
.pm-grid-screen { position: relative; display: block; overflow: hidden; border-radius: 6px; background: #fff; outline: 2px solid transparent; outline-offset: 3px; }
.pm-grid-screen iframe { position: absolute; left: 0; top: 0; border: 0; transform-origin: top left; pointer-events: none; }
.pm-grid-caption { overflow: hidden; text-overflow: ellipsis; white-space: pre; }
.pm-grid-item:hover .pm-grid-screen, .pm-grid-item:focus-visible .pm-grid-screen { outline-color: rgba(255, 255, 255, .55); }
.pm-grid-item.is-current .pm-grid-screen { outline-color: #4ade80; }
.pm-grid-item:focus-visible { outline: none; }
#pm-goto { position: fixed; left: 50%; top: 22px; z-index: 11; padding: 9px 16px; border-radius: 10px; background: rgba(20, 22, 26, .9); color: #fff; font: 600 15px/1.2 Inter, ui-sans-serif, system-ui, sans-serif; transform: translateX(-50%); box-shadow: 0 6px 24px rgba(0, 0, 0, .35); }
body.has-grid #pm-controls { display: none; }
@media print { #pm-controls { display: none; } }
`;
