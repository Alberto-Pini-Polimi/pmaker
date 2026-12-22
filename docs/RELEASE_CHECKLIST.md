# PMaker v1.0.0 release checklist

This checklist tracks the first stable release of PMaker. The repository remains
public for this release by maintainer decision; changing its visibility is
deferred and is not a prerequisite silently assumed to be complete.

Do not treat repository visibility, intellectual-property review, or commercial
licensing as completed merely because the application has been functionally
verified.

## 1. Repository visibility and access

- [ ] Change the repository visibility from public to private (deferred; not part
  of the current release sequence).
- [x] Confirm the repository visibility decision for this release: it remains
  public for now.
- [ ] Review the consequences of changing visibility later, including the fact
  that existing clones and downloads cannot be recalled.
- [ ] Review owner access, collaborators, account security, and two-factor
  authentication.

## 2. Intellectual property and third-party material

- [ ] Confirm the applicable university rules for software created as part of
  the thesis, including any supervisor, laboratory, funding, employment, or
  technology-transfer agreement.
- [ ] Record the intended copyright holder(s) for the application source.
- [ ] Review code history and dependencies for third-party contributions;
  Git commit authorship alone is not proof of legal ownership.
- [ ] Review the guided tour, sample presentations, generated .pmaker
  documents, and any agency example separately from the PMaker application.
- [ ] Obtain permission for third-party text, images, portraits, branding, or
  other assets included in distributable examples.
- [ ] Preserve dependency licences and notices; add THIRD_PARTY_NOTICES.md
  where appropriate.

## 3. Licensing strategy

- [x] Do not add an open-source licence (MIT, Apache-2.0, GPL, AGPL, MPL, etc.)
  as part of this release.
- [x] Confirm that no root LICENSE file is present; this release does not grant
  an open-source reuse licence.
- [ ] Add a concise copyright/proprietary notice identifying the confirmed
  rights holder, once ownership has been checked.
- [ ] Before commercial customer distribution, prepare a separate commercial
  licence/EULA covering permitted users, installations, updates, support,
  warranties, liability, and redistribution.
- [ ] Define separately how thesis supervisors, examiners, reviewers, and
  university repositories may access the software.

## 4. Product and documentation readiness

- [x] Update package.json and package-lock.json to version 1.0.0.
- [x] Review the main README for installation, document format, editing, and
  save behaviour.
- [ ] Complete the broader documentation review for architecture, deck format,
  development, deployment, and roadmap statements.
- [x] Add release notes describing the stable feature set, requirements,
  release scope, and known limitations.
- [ ] Remove or clearly separate non-product example content that is not
  cleared for distribution.

## 5. Functional verification

The maintainer reports that the functional verification has been completed.

- [x] From a clean checkout, run npm ci and npm run build on the release-
  preparation commit; the corresponding GitHub Actions run passed.
- [x] Start the app and check the browser console for runtime errors and
  unexpected warnings.
- [x] Open the guided tour and visit its tutorial slides.
- [x] Create a presentation; rename it; add, reorder, duplicate, and delete
  slides and chapters; verify presenter assignments.
- [x] Edit slide HTML and verify the live preview and navigation.
- [x] Save a new .pmaker file, reopen it, edit it, save again, and export a copy.
- [x] Verify presentation settings, slide counter overlay, and safe areas.
- [x] Verify System, Light, and Dark appearance.
- [x] Verify the AI prompt workflow, response validation, and application.
- [x] Check desktop and narrow viewport layouts.
- [x] Verify the production build at a project subpath.

## 6. Promotion to main

- [x] Re-fetch branch heads and confirm the candidate was based on the current
  main history.
- [x] Promote the candidate to main with a fast-forward update, preserving the
  original commit history.
- [x] Confirm main points to the exact candidate commit and tree.
- [x] Confirm the GitHub Actions build for the promoted application passed.
- [x] Keep the development branches available; nathan/phase-8 retains the
  additional 39 commits and has not been merged into this release.

## 7. Deployment and demonstrations

- [x] No GitHub Pages deployment is configured as part of this release.
- [ ] Decide whether the thesis needs a public product page, a controlled demo,
  or only a locally runnable application.
- [ ] If a public demo is needed, publish only a deliberately prepared demo
  build after reviewing what it exposes.
- [ ] Remember that a browser-delivered static bundle can be inspected by
  visitors even when its source repository is private.
- [ ] If restricted web access is required, use access-controlled hosting.
- [ ] Verify HTTPS and File System Access API behaviour in the target browsers.

## 8. Tag and publish v1.0.0

- [x] Confirm the v1.0.0 source scope: the 101-commit rebuild is included;
  the following 39 commits on nathan/phase-8 are excluded.
- [x] Prepare package.json, package-lock.json, and release notes for v1.0.0.
- [x] Confirm the CI run for the release-preparation commit succeeds.
- [ ] Create an annotated v1.0.0 tag on the exact final main commit.
- [ ] Publish the GitHub Release from v1.0.0.
- [x] Keep repository visibility unchanged for this release; private conversion
  is deferred.
- [ ] Record the final release commit, tag, distribution method, and known
  limitations.

## 9. Post-release safeguards

- [ ] Keep write access limited to the owner; explicitly review access before
  inviting collaborators.
- [ ] Consider protecting main against force pushes and branch deletion.
- [ ] Keep CI enabled for all branches and verify the main build after changes.
- [ ] Review workflow permissions and branch-push behaviour before relying on
  automated example generation.
- [ ] Define a separate process for customer feedback and commercial
  contributions.

---

## Current verified baseline

- Legacy release: [legacy_version](../releases/tag/legacy_version), pointing to
  c8a02ddf8a913ea119f0d860f481993aab6840f5; asset legacy.zip uploaded.
- New application source baseline: 787ea330e9388720cfe3463ebd5687dcf04ab342
  (the 101-commit fast-forward promotion to main).
- New release version: 1.0.0 (metadata prepared in this release commit).
- Default branch: main.
- Additional development: nathan/phase-8 is 39 commits ahead of the promoted
  main baseline and is intentionally excluded from this release.
- Repository visibility: public; private conversion deferred.
- Root project licence: none; no open-source reuse licence is granted.
- GitHub Actions build on release-preparation commit
  c762ae36aa46d978dc0cdaf6172650df1d59d7c1: passed (npm ci + npm run build).
- Manual functional verification: reported complete by the maintainer.
- The release-preparation commit includes package version 1.0.0, lockfile version
  1.0.0, release notes, and corrections to the development guide.
- Final release-preparation CI, annotated tag, and v1.0.0 publication: pending.

A checked functional item records the maintainer's confirmation. It is not a
claim that legal, ownership, third-party-asset, or commercial-distribution
reviews have also been completed.
