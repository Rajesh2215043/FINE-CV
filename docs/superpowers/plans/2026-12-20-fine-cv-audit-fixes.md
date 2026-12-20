# Fine CV Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the reproduced routing, security, autosave, import/editor, template, and PDF-preview defects in Fine CV without disturbing the existing landing-page work.

**Architecture:** Add a minimal Vitest + jsdom test harness, then make small focused changes at the code paths already traced during audit. Update React Router to its patched major only if the existing route/auth flows pass the compatibility gate; keep the local resume data model and Supabase persistence unchanged.

**Tech Stack:** React 18, TypeScript, Vite 5, React Router, Zustand, Supabase, Vitest, jsdom, Testing Library.

**Spec:** User’s request to scan the Fine CV application, resolve verified bugs, then suggest additional features; existing product requirements and architecture are in `README.md` and the audit findings from this session.

## Global Constraints

- Preserve the pre-existing local changes in `src/App.tsx`, `src/index.css`, and `src/pages/LandingPage.tsx`.
- Keep the existing React 18 stack and validate compatibility before retaining any React Router major upgrade.
- Do not modify Supabase schema or touch real user resume data during tests.
- Preserve the distinction between blank-start (`Create resume now`) and selecting a resume template.
- Keep generated content local/offline and user-editable where the UI promises editing.
- The resume preview and exported PDF should represent the same supported design settings, including an uploaded image background.
- Fix only verified defects; speculative concerns (such as external OCR asset loading) must remain documented as caveats unless reproduced.

## Review Focus

- A malformed or adversarial `next` query must not cause external navigation or a navigation exception; test backslashes, tabs/control characters, protocol-relative paths, and ordinary valid internal paths.
- A pending edit to one resume must still save after deleting a different resume; test with fake timers and mocked persistence.
- Importing valid personal details must remain possible when no content sections are selected; test zero selected sections with and without usable personal data.
- Creating a template-based resume must seed the intended sample content, while blank-start remains empty; test both paths.
- Uploaded image backgrounds must appear in the generated PDF; test a known data-URL image through PDF generation and inspect the resulting PDF output.

---

### Task 1: Add focused test infrastructure

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json`, `package-lock.json`
- Create: `src/test/setup.ts`

**Interfaces:**
- Produces: `npm test -- --run` executes Vitest tests with jsdom and React Testing Library matchers/setup; `npm test -- --watch` starts the watcher.

- [ ] Add Vitest, jsdom, `@testing-library/react`, and `@testing-library/jest-dom` as dev dependencies compatible with the current Vite 5 / Node 20+ setup.
- [ ] Configure the React plugin, jsdom environment, test setup file, and test discovery for `src/**/*.{test,spec}.{ts,tsx}`.
- [ ] Add the `test` script; verify a minimal smoke test runs successfully before adding bug-specific tests.

### Task 2: Patch router security and remove the ambiguous bare editor route

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify: `src/pages/AuthPages.tsx`
- Modify: `src/App.tsx`
- Modify: `README.md`
- Create: `src/pages/AuthPages.test.tsx`
- Create: `src/App.routes.test.tsx`

**Interfaces:**
- `safeNext(raw: string | null): string` returns only a valid same-origin internal pathname/search/hash, otherwise `/resumes`.
- The route contract keeps public `/resume/:shareId` and protected `/resume/:resumeId/{content,customization,ai-tools}`; no protected bare `/resume/:resumeId` route competes with the public share route.

- [ ] Write `safeNext` tests for `/resumes`, a valid internal editor path with query/hash, `//evil.example`, `/\\evil.example`, tab/newline/control input, encoded authority-like values, and an absolute external URL; assert valid paths are preserved and invalid input falls back to `/resumes`.
- [ ] Run those tests and confirm the unsafe slash-backslash/control cases fail before the fix.
- [ ] Upgrade `react-router-dom` to `7.18.8` (which brings the patched router dependency); run the route/auth tests, typecheck, and build. If the V7 migration breaks supported flows, stop and report compatibility rather than applying a forced or partial upgrade.
- [ ] Implement strict same-origin path validation in `safeNext` using URL parsing and explicit rejection of backslashes/control characters; preserve legitimate internal path, query, and hash.
- [ ] Remove the redundant protected bare editor redirect and its now-unused `EditorRedirect`/`useParams` code; keep `/resume/:shareId` public and editor subroutes protected.
- [ ] Update README route/root behavior to match the actual landing-page and route structure.
- [ ] Verify `npm audit --omit=dev` reports no remaining React Router advisories and run the focused tests.

### Task 3: Preserve pending autosaves when deleting another resume

**Files:**
- Modify: `src/store/resumeStore.ts`
- Create: `src/store/resumeStore.test.ts`

**Interfaces:**
- `useResumeStore.getState().deleteById(id)` may cancel the current debounce only when the deleted resume is the current one; deleting another row must leave the current pending save scheduled.

- [ ] Mock `../lib/api`, use fake timers, seed two resumes, open one, make an edit, then call `deleteById` for the other.
- [ ] Assert the test fails before the fix because the pending save timer is canceled and `api.updateResume` is not called after the debounce interval.
- [ ] Change `deleteById` so it captures whether the target is current before deleting; cancel/clear current draft state only for that target, and do not cancel the save timer for a different current resume.
- [ ] Verify deleting the current resume still clears its draft/current state, while deleting a non-current resume allows the current edit to save.

### Task 4: Correct template, import, and cover-letter interactions

**Files:**
- Modify: `src/store/resumeStore.ts`
- Modify: `src/components/ImportResumeModal.tsx`
- Modify: `src/pages/editor/AiToolsTab.tsx`
- Create: `src/store/resumeStore.templates.test.ts`
- Create: `src/components/ImportResumeModal.test.tsx`
- Create: `src/pages/editor/AiToolsTab.test.tsx`

**Interfaces:**
- Template selection creates populated sample content; blank-start creates empty content.
- Import is allowed when at least one selected section or usable personal details/links will be imported; it is disabled only when the resulting content is empty.
- Generated cover-letter text remains controlled by `letter` state and is editable.

- [ ] Write tests proving selected-template creation produces non-empty sample sections while `createBlank()` stays empty; verify the current `populated:false` template path fails.
- [ ] Change only `createFromTemplate` to create the populated sample record; leave `createBlank` unchanged.
- [ ] Test import review with zero selected sections and valid personal details/links (enabled and import callback receives them), and with no personal details/links and zero selected sections (disabled).
- [ ] Replace the `selected.size`-only gate with validation of the actual selected output (`personal`, links, or chosen sections); ensure the error message reflects when nothing usable will be imported.
- [ ] Render the cover-letter modal, generate or seed letter text, and assert the textarea accepts edits and updates the controlled value.
- [ ] Remove `readOnly`, wire `onChange` to the `letter` state, and verify copy/download use the edited text.

### Task 5: Match uploaded image backgrounds in exported PDFs

**Files:**
- Modify: `src/lib/pdf.tsx`
- Create: `src/lib/pdf.test.tsx`

**Interfaces:**
- `PdfResume` renders `design.palette.image` as the page background when `design.palette.mode === 'image'` and an image URL exists; it retains the existing charcoal fallback when no image is present.

- [ ] Add a test using a small valid PNG data URL in image palette mode and generate a PDF blob; inspect the PDF with PDF.js to assert that an image paint operation/resource exists, and verify solid-color mode has no background image resource.
- [ ] Run the image-background test and confirm it fails against the current fixed-charcoal-only PDF page.
- [ ] Add the image layer to the PDF page before the existing dark overlay and resume content; preserve the solid charcoal fallback for missing/invalid image data.
- [ ] Re-run the PDF test and visually compare an exported image-background PDF to the HTML preview using the same sample design.

### Task 6: Full verification and audit report

**Files:**
- No additional source changes unless verification exposes a regression.

- [ ] Run `npm test -- --run` and confirm all new tests pass.
- [ ] Run `npx tsc --noEmit` and `npm run build`; resolve any regressions introduced by React Router 7 or the fixes.
- [ ] Run `npm audit --omit=dev` and record whether runtime dependency advisories remain.
- [ ] Recheck authenticated routes, public shared-resume not-found path, import review, editable cover letter, autosave after deleting a non-current resume, blank/template creation, and PDF image background in the browser without modifying or deleting existing user resumes.
- [ ] Confirm `git status --short` still includes and preserves the pre-existing landing-page edits; summarize confirmed fixes, unresolved risks, and the separately supplied feature suggestions.
