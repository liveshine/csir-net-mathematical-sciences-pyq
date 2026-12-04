# Gemini / Google AI Studio handoff — start from this project

You are taking over an existing CSIR NET Mathematical Sciences previous-year-question website project. **Do not start from an empty project. Inspect the repository first.** The user is working primarily from an Android phone, so avoid workflows that require a local desktop, terminal, or manually editing many files.

## Your first job

1. Inspect `README.md`, this file, `docs/DATA_STATUS.md`, the `src/` code, `public/data/CSIR-MS-2011-JUNE-MASTER.json`, `database/`, and `source-package/`.
2. Confirm that the app reads the 120-question master JSON and all 24 PNG assets from the existing project.
3. Do not ask for the same files to be uploaded again if the project contains them.
4. Do not overwrite or silently change the master JSON, SQL, original package, or original visual files.
5. Run `npm test` and `npm run build` in the environment you control. Report only checks that really ran; distinguish `PASSED`, `FAILED`, and `NOT RUN`.
6. Fix application code and project configuration as necessary, but preserve source data byte-for-byte unless the user explicitly authorizes a data correction.

## Source-of-truth and accuracy constraints

- The primary dataset is `public/data/CSIR-MS-2011-JUNE-MASTER.json`.
- The identical source-deliverable copy is in `source-package/`.
- There are 120 questions and 480 options; original order and IDs must be preserved.
- The 24 visual assets are real PNG crops. Use the supplied PNGs, not generated or redrawn figures.
- The dataset records 24 unresolved verification issues and no human-verified questions/assets.
- The official answer key is unavailable. Never invent correct options, solutions, scores, or ranking.
- Exam duration (180 minutes), maximum marks (200), Part A limit 15, Part B limit 25, and Part C limit 20 are present in the supplied exam rules. Keep the source references visible in the admin/review area.
- Part A and Part B are single-select; Part C is multiple-select, where the source says all correct selections are required for credit. Do not calculate marks without an official key.
- If any transcription, formula, sign, figure, label or table is unclear, retain it and flag it for human review. Never guess.

## Existing implementation

The project currently provides a React/Vite practice UI with:
- question/part/unit navigation and palette;
- KaTeX rendering;
- image support for stem and graphical options;
- timer and locally persisted responses;
- Part A/B/C attempt limits;
- mark-for-review, clear response, previous/next and submit summary;
- no fabricated score.

The supplied older `EXAM-PREVIEW.html` is kept under `source-package/` for traceability. It is an old reference artifact, not the app entry point. Do not copy its script into the new app.

## June 2015 repository data import note

Do not ask the user to attach a ZIP to Google AI Studio. Read `AI_STUDIO_HANDOFF_2015.md` and `docs/2015_AI_STUDIO_REPO_IMPORT.md`. As of the current documentation commit, only the 2015 folder README is present; the extracted data files and PNGs are not yet committed. Verify their existence before starting integration. If missing, list exact paths and ask the user to upload the extracted files directly to GitHub. Never claim to have loaded data that is not in the repository.

## Build the next version

First stabilize this June 2011 paper. Add:
1. A polished admin/data-review screen showing all 120 questions, verification issues, source filenames, source set, human review status and image status.
2. A robust exam session model with safe resume/reset behavior and a test covering timer expiry, refresh, attempt caps and multi-select options.
3. A paper registry so more sessions/years can be added through data files rather than hard-coded page logic.
4. A documented, secure backend interface for PostgreSQL/Supabase. The provided `database/schema.sql` and `database/seed-june-2011.sql` are the starting point; review their compatibility before using them. No database secrets in client-side code.
5. Automated validation to ensure every question has four options, IDs are unique, order is correct, visual references resolve, section totals reconcile, and answer-key fields remain null unless an official key is supplied.
6. Accessibility and responsive checks for small Android screens.

## Required behavior

- Keep the mobile-first interface usable on a 360px-wide phone.
- Do not require the user to download and re-upload each image.
- Keep image assets local in the project and preserve filenames.
- Store an exam attempt under a paper/version identifier so new paper updates do not overwrite old attempts.
- If a future database connection fails, show a clear error and do not silently switch to fake data.
- No generated placeholder questions.

## How to report back

Return the actual changed project files / repository commits. Include a concise build and test report with exact commands and outcomes. Identify remaining blockers. Do not merely provide code snippets in chat; modify the project itself.
