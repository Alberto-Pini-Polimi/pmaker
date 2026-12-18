# Slide runtime boundary

The runtime will be implemented as an independent module rather than being tied to
the editor UI.

Its initial public contract is expected to cover:

- mounting an HTML slide in an isolated browsing context;
- setting and reading the current build directly (without synthesizing key presses);
- pausing and resuming slide animations;
- disposing listeners, timers, and other resources.

This module is intentionally not implemented in the architecture-foundation
commit. The editor and player should agree on this contract before runtime
behavior is added.
