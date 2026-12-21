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
body.is-idle { cursor: none; }
body.is-idle #pm-controls { opacity: 0; pointer-events: none; }
@media print { #pm-controls { display: none; } }
`;
