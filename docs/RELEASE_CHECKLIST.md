# PMaker v1.0.0 release checklist

This checklist tracks the first stable, proprietary release of PMaker. The
intended distribution model is a privately maintained codebase with no external
code contributions unless explicitly authorised.

Do not create the v1.0.0 tag until the release gates below have been reviewed.
Do not publish this repository's production bundle as a public demo by default.

## 1. Repository privacy and access

- [ ] Change the repository visibility from public to private before further
  product development or sharing of new implementation details.
- [x] Check the current public fork count: zero forks were reported at review.
- [ ] Review the consequences of changing visibility: current stars/watchers
  may be erased, and any copies already cloned by others cannot be recalled.
- [ ] Confirm that only the owner has access; do not invite external
  collaborators unless there is a specific, documented reason.
- [ ] Keep the repository under the intended individual/organisation account
  and review account security, including two-factor authentication.
- [ ] Remember that making a repository private limits future access but does
  not retroactively revoke copies made while it was public.

## 2. Intellectual property and thesis constraints

- [ ] Confirm the applicable university rules for software created as part of
  the thesis, including any supervisor, laboratory, funding, employment, or
  technology-transfer agreement.
- [ ] Record the intended copyright holder(s) for the application source.
- [ ] Review code history and dependencies for third-party contributions;
  Git commit authorship alone is not proof of legal ownership.
- [ ] Review the guided tour, sample presentations, generated .pmaker
  documents, and Luca agency example separately from the PMaker application.
- [ ] Obtain permission for any third-party text, images, portraits, branding,
  or other assets included in distributable examples.
- [ ] Preserve the licences and notices of all dependencies and vendored
  libraries. Add THIRD_PARTY_NOTICES.md where appropriate.

## 3. Proprietary licensing strategy

- [x] Do not add an open-source licence such as MIT, Apache-2.0, GPL, AGPL, or
  MPL as part of this release.
- [x] No root LICENSE file is currently present; absent a licence, default
  copyright rules apply.
- [ ] Add a concise copyright/proprietary notice identifying the confirmed
  rights holder, once ownership has been checked.
- [ ] Before distributing PMaker to customers, prepare a separate commercial
  licence/EULA covering permitted users, installations, updates, support,
  warranties, liability, and restrictions on redistribution.
- [ ] Define separately how thesis supervisors, examiners, reviewers, and
  university repositories may access the software and documentation.

## 4. Product and documentation readiness

- [ ] Update package.json and package-lock.json to version 1.0.0.
- [ ] Review the README for accurate installation, supported browser, file
  handling, save/export, and security-context requirements.
- [ ] Review architecture, deck-format, development, deployment, and roadmap
  documentation for stale statements.
- [ ] Add release notes describing the stable feature set, important changes,
  limitations, and known issues.
- [ ] Remove or clearly separate non-product example content that is not
  cleared for commercial redistribution.

## 5. Functional verification

- [ ] From a clean checkout, run npm ci and npm run build.
- [ ] Start the dev server and check the browser console for runtime errors and
  unexpected Vite warnings.
- [ ] Open the guided tour and visit every tutorial slide.
- [ ] Create a new presentation, rename it, add/reorder/duplicate/delete slides
  and chapters, and verify presenter assignments.
- [ ] Edit slide HTML and verify the live preview, navigation, and data steps.
- [ ] Save a new .pmaker file, reopen it, make a change, save again, and export
  a separate copy.
- [ ] Verify presentation settings, overlays, counters, and safe areas.
- [ ] Verify System, Light, and Dark themes.
- [ ] Verify the AI prompt flow: modify and replace modes, prompt copy, response
  paste, HTML validation, apply, and subsequent manual save.
- [ ] Check the app at desktop and narrow/mobile viewport sizes.
- [ ] Test the production build at a project subpath, not only at localhost or
  the domain root.

## 6. Promote the candidate to main

- [ ] Re-fetch both branch heads and confirm main has not changed since review.
- [ ] Confirm the candidate is still based on the current main history.
- [ ] Perform a non-force merge to main, preserving the existing commit history.
- [ ] Confirm the merge commit contains the exact reviewed candidate tree.
- [ ] Wait for the main CI run and require it to pass.
- [ ] Keep the development branch until the release is verified.

## 7. Deployment and demonstrations

- [x] Do not configure public GitHub Pages publishing from the private product
  repository as part of the proprietary release.
- [ ] Decide whether the thesis needs a public product page, a controlled demo,
  or only a locally runnable application.
- [ ] If a public demo is needed, publish only a deliberately prepared demo
  build from a separate repository or hosting project after reviewing what it
  exposes.
- [ ] Remember that a browser-delivered static bundle can be inspected by
  visitors even when its source repository is private.
- [ ] If restricted web access is required, use an access-controlled hosting
  solution; do not assume GitHub Pages from a private repository is private.
- [ ] Verify HTTPS and File System Access API behaviour in the target browsers.

## 8. Tag and publish v1.0.0

- [ ] Confirm that the final main commit is the reviewed, tested release tree.
- [ ] Create an annotated v1.0.0 tag on that exact commit.
- [ ] Publish a GitHub Release from v1.0.0 with release notes.
- [ ] Keep the repository private; the tag and release should remain available
  only to people with repository access.
- [ ] Record the release commit, tag, distribution method, and known limitations.

## 9. Post-release safeguards

- [ ] Keep write access limited to the owner; explicitly review access before
  inviting any collaborator.
- [ ] Protect main against force pushes and branch deletion.
- [ ] Keep CI enabled for all branches and verify the main build after each
  direct merge.
- [ ] Review the Luca example-generation workflow's write permissions and
  branch-push behaviour before relying on it in the long term.
- [ ] Define a separate process for customer feedback and commercial
  contributions; do not accept external code changes by default.

---

## Current verified baseline

- Candidate branch: rebuild/architecture-foundation
- Candidate commit when this checklist was last reviewed:
  56af2a57c695b2063dd0c15a551a889042adec3f
- Candidate CI: passed (type-check and production build)
- Default branch: main
- Repository visibility at review: public (conversion to private not yet done)
- Public forks reported at review: zero
- Stars reported at review: four
- Root project licence: none (intentionally proprietary for now)
- GitHub Pages: not configured; no public deployment is planned for the
  proprietary product repository

Checked items above mean that the repository state or CI result was verified;
they do not imply that the application has undergone the full manual test pass.
