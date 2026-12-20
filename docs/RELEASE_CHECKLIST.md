# PMaker v1.0.0 release checklist

This checklist tracks the first stable release from the current development branch
to `main`, the GitHub Release, and the public GitHub Pages deployment.

Do not create the `v1.0.0` tag or publish the stable site until the release gates
below have been reviewed.

## 1. Release scope and repository review

- [x] Confirm the candidate branch is `rebuild/architecture-foundation`.
- [x] Confirm the latest candidate commit passes GitHub Actions CI
  (`bac4e96623f1fbe497d9f872936857e02720f839`).
- [ ] Review the complete `main...rebuild/architecture-foundation` diff,
  including added, removed, and renamed files.
- [ ] Verify that the intended source, examples, documentation, generated
  artifacts, and vendored dependencies are all meant to be public.
- [ ] Check that no credentials, personal data, private notes, or unintended
  local files are included.
- [ ] Confirm the guided tour, sample `.pmaker` project, and Luca agency example
  are intentional parts of the public repository.

## 2. Licensing and third-party notices

- [ ] Choose the project license and add its complete text as root `LICENSE`.
- [ ] Confirm the copyright holders have the rights to license the project
  source, documentation, illustrations, and example material.
- [ ] Confirm permission to redistribute the portraits and other contributed
  media included in the example project.
- [ ] Review dependency and vendored-asset licenses; preserve their notices and
  add a root `THIRD_PARTY_NOTICES.md` or `NOTICE` where appropriate.
- [ ] Document any assets or example content that are distributed under terms
  different from the application source.

## 3. Product and documentation readiness

- [ ] Update `package.json` and `package-lock.json` to version `1.0.0`.
- [ ] Review the README for accurate installation, supported browser, file
  handling, save/export, and security-context requirements.
- [ ] Review architecture, deck-format, development, deployment, and roadmap
  documentation for stale statements.
- [ ] Add release notes describing the stable feature set, important changes,
  limitations, and known issues.
- [ ] Check that the repository description, topics, and social preview are
  suitable for a public project.

## 4. Functional verification

- [ ] From a clean checkout, run `npm ci` and `npm run build`.
- [ ] Start the dev server and check the browser console for runtime errors and
  unexpected Vite warnings.
- [ ] Open the guided tour and visit every tutorial slide.
- [ ] Create a new presentation, rename it, add/reorder/duplicate/delete slides
  and chapters, and verify presenter assignments.
- [ ] Edit slide HTML and verify the live preview, navigation, and data steps.
- [ ] Save a new `.pmaker` file, reopen it, make a change, save again, and export
  a separate copy.
- [ ] Verify presentation settings, overlays, counters, and safe areas.
- [ ] Verify System, Light, and Dark themes.
- [ ] Verify the AI prompt flow: modify and replace modes, prompt copy, response
  paste, HTML validation, apply, and subsequent manual save.
- [ ] Check the app at desktop and narrow/mobile viewport sizes.
- [ ] Test the production build at a project subpath, not only at localhost or
  the domain root.

## 5. Promote the candidate to main

- [ ] Re-fetch both branch heads and confirm `main` has not changed since review.
- [ ] Confirm the candidate is still based on the current `main` history.
- [ ] Perform a non-force merge to `main`, preserving the existing commit history.
- [ ] Confirm the merge commit contains the exact reviewed candidate tree.
- [ ] Wait for the `main` CI run and require it to pass.
- [ ] Keep the development branch until the release and deployment are verified.

## 6. GitHub Pages deployment

- [ ] Add a GitHub Actions workflow that builds the app and deploys `dist/`
  through the official GitHub Pages Actions flow.
- [ ] Ensure the workflow has only the required Pages and OIDC permissions.
- [ ] Select GitHub Actions as the repository Pages publishing source if GitHub
  does not enable it automatically.
- [ ] Deploy from `main` only; do not deploy feature branches or pull requests.
- [ ] Open the published URL and verify CSS, JavaScript, SVGs, and other assets.
- [ ] Exercise the production app over HTTPS, including open/save support in a
  browser that supports the File System Access API.
- [ ] Verify that a failed build does not replace the last successful deployment.

## 7. Tag and publish v1.0.0

- [ ] Confirm the Pages deployment is successful and points to the reviewed
  `main` release commit.
- [ ] Create an annotated `v1.0.0` tag on that exact commit.
- [ ] Publish a GitHub Release from `v1.0.0` with the release notes.
- [ ] Check that GitHub marks `v1.0.0` as the latest release.
- [ ] Add or update the public website link in the repository metadata and README.

## 8. Post-release safeguards

- [ ] Configure `main` protection/rules: require pull requests if desired,
  require successful CI, disallow force pushes, and disallow branch deletion.
- [ ] Review the Luca example-generation workflow's write permissions and
  branch-push behavior before enabling stricter `main` rules.
- [ ] Confirm a normal feature branch can still run CI without deploying.
- [ ] Record the release commit, tag, Pages URL, and any known limitations.

---

## Current verified baseline

- Candidate branch: `rebuild/architecture-foundation`
- Candidate commit at checklist creation: `bac4e96623f1fbe497d9f872936857e02720f839`
- Candidate CI: passed (type-check and production build)
- Default branch: `main`
- Root project license: not present at checklist creation
- GitHub Pages: not configured at checklist creation

Checked items above mean that the repository state or CI result was verified;
they do not imply that the application has undergone the full manual test pass.
