# Google AI Studio — CSIR NET PYQ project handoff

You are taking over the existing private repository:
https://github.com/liveshine/csir-net-mathematical-sciences-pyq

**Do not create a new project or replace the existing application.** Continue the current React/Vite application and preserve the June 2011 implementation and source data.

## Repository state already inspected

- Default branch: `main`
- Starting commit: `301204ef142e1bcb49b48fa886cb4aedb44d6916`
- The repository already contains a React 18 + Vite application, KaTeX math rendering, the June 2011 master data, source package, extracted PNGs, SVG-style diagrams, exam navigation, timer, local attempt persistence, review marking, unit navigation, tests, scripts and GitHub Actions CI.
- The latest GitHub Actions run for the starting commit completed successfully. This is evidence for the checks in that workflow, not proof of every browser/device scenario.
- There is no live database or server-side grading backend yet.
- The current app is still hard-coded to load the June 2011 master JSON. A paper registry and data adapters are needed before multiple papers can be selected.

Read first: `README.md`, `GEMINI.md`, `GEMINI_HANDOFF_PROMPT.md`, `docs/ARCHITECTURE.md`, `docs/BUILD_STATUS.md`, `docs/DATA_STATUS.md`, `src/App.jsx`, `src/lib/exam.js`, `src/lib/exam.test.js`, `src/App.test.jsx`, `scripts/check-data.mjs`, `scripts/generate-hd-assets.mjs`, `database/master.schema.json`, and `public/data/CSIR-MS-2011-JUNE-MASTER.json`.

## June 2011 — preserve the existing paper

- 120 questions, 480 options, 24 original PNG visual assets.
- English-only master format.
- No official answer key was supplied; do not invent answers or calculate correctness/marks for 2011.
- 24 unresolved verification issues; no questions/assets human-verified.
- Keep the 2011 app, data and tests working. Do not rewrite its source JSON or assets; add adapters around it.

## June 2015 Set A — user-supplied data

The user has the prepared handoff package locally, but Google AI Studio does not accept ZIP upload. **Do not ask the user to attach a ZIP to AI Studio.**

The GitHub repository currently contains only `data/papers/2015-JUNE-SET-A/README.md`; the actual 2015 source package files have NOT yet been uploaded to GitHub. The available GitHub editing connection in this workflow can commit UTF-8 text files but cannot transfer the local uploaded ZIP/XLSX/PNG binary bytes into GitHub. Do not pretend the 2015 files are present.

The user must first extract `CSIR-MS-2015-JUNE-SET-A-COMPLETE-PACKAGE.zip` on Android and upload its extracted files to GitHub under:
`data/papers/2015-JUNE-SET-A/source-package/`

The separate human-review workbook should be placed in that same folder. The four PNGs should be placed under:
`data/papers/2015-JUNE-SET-A/assets/`

Do not upload ZIPs to AI Studio. Once the extracted files and PNGs are present in the GitHub repository, AI Studio can read them directly through the connected repository. Check for required files before implementation; if any are missing, list the exact missing paths and stop rather than guessing.

The source package includes English/Hindi JSON (120 each), separate answer-key JSON (120 entries), answer-key review JSON, JSON Schema, SQL schema/seed, source manifest, validation report, human-review workbook, import guide, four PNG crops (Q003, Q004, Q013, Q014), and batch-level data/reviews/manifests/asset archives.

## 2015 data status and limitations

- 120 English questions and 120 Hindi questions, paired by IDs `2015-JUNE-A-Q001` through `2015-JUNE-A-Q120`.
- Section totals: Part A 20, Part B 40, Part C 60.
- 120 answer records structurally mapped to question IDs.
- English: 109 `TRANSCRIBED_UNVERIFIED`, 11 `NEEDS_HUMAN_REVIEW`, zero verified.
- Hindi: 91 `TRANSCRIBED_UNVERIFIED`, 29 `NEEDS_HUMAN_REVIEW`, zero verified.
- Review workbook: 34 question-level issue rows and 3 answer-key issue rows. Keep unresolved items visible; do not auto-resolve.
- Four small PNG crops exist for Q003/Q004/Q013/Q014 (about 190–215 px wide), not HD. The original 30 question scans and original answer-key scan are not included. Do not claim source-level verification or recropping from unavailable scans; do not upscale and call HD.
- The answer document labels itself “FINAL ANSWER KEY” but does not explicitly say “Official”. Preserve the exact provenance and do not claim independent authentication.
- No solutions/explanations are supplied. Do not generate guessed solutions.
- Question JSON has null answer fields. Keep the answer-key file separate.

### Page 2 clarification from the user

Printed page 2 (`mathA_June2015(1).jpg`) is a rough-work page, not a question page. Its absence does not make the question database incomplete. Add an auditable note that this is a user-provided clarification. Do not ask for page 2 or count it as missing question content. Preserve the original package unchanged.

### Special answer-key cases

- Q031: Part B is single-select, but either option 1 OR option 2 is accepted. Use `ANY_ONE_OF_ACCEPTED_OPTIONS`; do not require both.
- Q038: option 4 is bold/revised. Preserve `REVISED_ANSWER` status and provenance.
- Part C uses exact-set / all-required / no-partial-credit scoring. Support both one-correct and multiple-correct cases.

### June 2015 rules (do not reuse 2011 settings blindly)

- 180 minutes; 200 marks.
- Part A: 20 questions, max 15 evaluated, +2 correct, −0.5 wrong, single-select.
- Part B: 40 questions, max 25 evaluated, +3 correct, −0.75 wrong, single-select with Q031 exception.
- Part C: 60 questions, max 20 evaluated, +4.75 correct, no negative marking, one-or-more correct, all-required/no partial credit.
- Over-attempt wording evaluates only the first prescribed number per part. If “first” is not defined as printed order or response order, do not invent the interpretation. Preserve responses and document the chosen policy.

## Required implementation

### A. Canonical multi-paper model

Create a paper registry with paper ID, year, session, set, subject, available languages, duration, section metadata, package version and review status.

Create source adapters that normalize each original format into a shared runtime contract. Keep the raw files immutable:
- 2011: one master JSON with paper, rules, sections, questions, visual assets and answer-key status.
- 2015: separate English/Hindi JSON files, language-specific section labels, same bilingual IDs, asset ID arrays and separate answer-key JSON.

Do not rewrite original source JSON simply to force a matching shape. Normalize in adapters.

### B. Extend the existing website

Add paper selection by year/session/set, language selection, stable bilingual switching, data-driven Part/Unit navigation, paper-specific exam rules/scoring and paper-version-specific saved attempts. Language switching must preserve the same question ID, answer selections, review marks and navigation.

Keep the existing June 2011 selectable and functional.

### C. Answer-key security

The frontend is static. Any answer JSON placed under `public/` or in the client bundle can be downloaded.
- Keep the 2015 raw answer key in a non-public source directory.
- Do not expose correct answers in active question payloads or browser bundles.
- Secure grading requires a server-side endpoint/database. Do not claim a static frontend can hide answers.
- Never put service-role keys/secrets in client code or `VITE_*` variables.
- Do not invent 2011 answers.

If backend access is not available, label the feature as local practice/review rather than secure examination mode.

### D. Visuals and mathematics

Keep 2011 PNG/SVG behavior intact. Wire the four 2015 PNGs to their question IDs. Remove the 2011-only hard-coded SVG allow-list in favor of paper-aware asset metadata without breaking 2011. Do not AI-generate diagrams or upscale small 2015 crops. SVG recreation is allowed only when all details are clear; retain original PNGs and mark new SVGs unverified pending human review.

### E. Reusable importer for 2011–2025 and later

Create a paper-import template and validation pipeline. Each paper may differ in language availability, set count, sections, question count, rules and assets. The pipeline must keep provenance, separate answer keys, source manifests, review issues, package version and audit history. Do not hard-code 120 questions or bilingual format.

## Tests and acceptance criteria

Keep all current 2011 tests. Add tests for:
- 2011 and 2015 registry selection and data normalization;
- 2015 bilingual pairing and stable language switching;
- all answer IDs/options valid;
- Q031 OR behavior and Q038 revision provenance;
- Part C exact-set/no-partial-credit scoring;
- paper-specific rules and attempt limits;
- storage isolation by paper/version;
- all four 2015 image references;
- pending review states and page-2 clarification;
- no answer-key leakage into public build files.

Run `npm test` and `npm run build`. Run mobile/browser tests only if available. Report exact commands and actual results; separate PASS, FAIL and NOT RUN. Keep CI green.

## Work process and deliverables

1. Confirm access to the private repository and attached handoff ZIP.
2. Inspect source data before editing.
3. Create a new branch from current `main`; do not work directly on `main`.
4. Import the 2015 extracted files and exact original uploads.
5. Implement paper registry, adapters, 2015 bilingual support and scoring.
6. Add automated validation and tests.
7. Commit and open a PR to `main`; do not merge automatically.

Report branch/PR, files changed, 2011 preservation, 2015 integration, tests and actual outcomes, answer-key security state, outstanding human-review issues, unavailable scans and the repeatable procedure for adding remaining years.

Do not start from scratch, silently rewrite source data, claim human verification, or expose answer keys in a static public build.
