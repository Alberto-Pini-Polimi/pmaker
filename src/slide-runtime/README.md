# Slide runtime

Standalone presentation player used by the single-file HTML export.

- `player.js`: reads the deck embedded in `#pm-deck`, shows one slide at a time
  in a sandboxed iframe, drives `data-step` builds through the `slideui`
  messages (`setBuild`, `queryState`, `build-state`), draws native overlays,
  handles keyboard, click, touch, full screen and `#n` deep links.
- `slide-bridge.js`: injected first in every exported slide; forwards
  navigation keys, clicks and swipes to the player so that steps and slides
  are decided in one place.
- `player-styles.ts`: the player's CSS.
- `overlay-appearance.ts`: overlay CSS shared with the editor preview.

The editor's in-app presentation mode still uses its own preview iframe; it
can move to this player later without changing the exported format.
