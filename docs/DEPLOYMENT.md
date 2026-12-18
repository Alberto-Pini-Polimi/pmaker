# Static deployment

PMaker builds into static files. No Node.js process, API server, or backend is
required on the production host.

## Build

```bash
npm ci
npm run build
```

Publish the contents of `dist/`. The Vite base path is relative (`./`) so the
same build can be served from a domain root or a project subpath, including a
GitHub Pages project site.

## GitHub Pages

Configure the repository's Pages source to use a GitHub Actions workflow that
builds the project and publishes `dist/`. This deployment is a static website;
the user's presentation files are opened and saved locally by their browser.

## Homelab (Caddy or Nginx)

Copy `dist/` to a directory served by the web server. The host only needs to
serve static files. Caddy and Nginx can both serve the generated directory
directly.

## HTTPS requirement

The File System Access API used by PMaker is available only in secure contexts
in supporting browsers. Use HTTPS for a hosted site, including on a homelab, or
run the application on `localhost` during development. The application warns
and disables document actions if the browser APIs or secure context are missing.
