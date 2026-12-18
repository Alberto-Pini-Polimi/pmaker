import { defineConfig } from "vite";

// Relative asset paths allow the same build to be served from a domain root,
// a GitHub Pages project subpath, or a subdirectory on a homelab web server.
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
