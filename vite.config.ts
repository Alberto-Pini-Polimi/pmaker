import { defineConfig } from "vite";
import { claudeCodeBridge } from "./tools/claude-code-bridge";

// Relative asset paths allow the same build to be served from a domain root,
// a GitHub Pages project subpath, or a subdirectory on a homelab web server.
export default defineConfig({
  base: "./",
  // Dev only: lets PMaker use the Claude subscription signed in to Claude Code.
  plugins: [claudeCodeBridge()],
  server: {
    // Listen on the IPv4 loopback explicitly: on some Windows machines
    // "localhost" resolves to ::1 only, and the browser then gets
    // ERR_CONNECTION_REFUSED on http://localhost:5173. 127.0.0.1 is still a
    // secure context, so the file picker APIs keep working.
    host: "127.0.0.1",
    port: 5173,
    // Fail loudly instead of silently moving to 5174 when the port is taken.
    strictPort: true,
    // Open the right URL automatically when `npm run dev` starts.
    open: true
  },
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
