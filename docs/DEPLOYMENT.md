# Static deployment

PMaker is designed to build into static files. No Node.js process is required on
the production host.

## Build

```bash
npm install
npm run build
```

Publish the contents of `dist/`. The Vite base path is relative (`./`) so the
same build can be served from a domain root or a project subpath, including a
GitHub Pages project site.

## GitHub Pages

After deciding to publish this branch, configure the repository's Pages source
to use a GitHub Actions workflow that builds the project and publishes
`dist/`. A deployment workflow is intentionally not enabled in this
foundation commit; publishing should be an explicit repository-level choice.

## Homelab (Caddy or Nginx)

Copy `dist/` to a directory served by the web server. The host only needs to
serve static files; the application does not require an API or server-side
runtime.

For example, a Caddy site can point its root at the generated directory and use
the normal static file server. Nginx can do the equivalent with a static
`root` and `try_files` fallback to `index.html`.

## Secure context requirement

The browser's directory picker is available only in secure contexts. Use HTTPS
for a hosted site, including on a homelab, or run the application on
`localhost` during development. Archive import remains the fallback when the
directory picker is unavailable.
