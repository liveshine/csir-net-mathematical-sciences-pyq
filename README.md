# CSIR NET Mathematical Sciences — PYQ Practice

A mobile-first React/Vite starter project built around the supplied **CSIR NET Mathematical Sciences, June 2011** question package. It is intentionally structured so Gemini / Google AI Studio can extend it to additional examination years without rewriting the June 2011 data.

> **Data status:** the supplied master dataset contains 120 questions, 480 options and 24 visual assets. The package reports 24 unresolved verification issues, zero human-verified questions/assets, and no official answer key. The app preserves those limitations and does not calculate a score.

## Current first milestone

- 120 questions in source order, with all 480 supplied options.
- Part A and B single-select controls; Part C multi-select controls.
- Part/Unit navigation and question palette.
- 180-minute timer, sourced from the paper's front-page instructions.
- Attempt limits sourced from the paper: Part A 15, Part B 25, Part C 20.
- Mark for Review, Clear Response, Previous / Next, submit summary.
- Responses and timer start are stored in this browser's `localStorage`.
- KaTeX rendering for inline and display mathematics.
- Original extracted PNG visual assets loaded from `public/assets/`.
- No answer key, correct-answer flags, or fabricated score.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build:

```bash
npm run build
npm run preview
```

Run the automated data/logic checks:

```bash
npm test
```

## Main project structure

```text
src/
  App.jsx                  Main practice interface and session state
  main.jsx                 React entry point
  styles.css               Responsive mobile-first styling
  components/
    MathText.jsx           KaTeX renderer
    QuestionPalette.jsx    Question navigation palette
    VisualAsset.jsx        Linked question/option PNGs
  lib/
    exam.js                Attempt-limit and session helpers
    exam.test.js           Data contract and behavior tests
public/
  data/                    Served master JSON (canonical source copy)
  assets/                  24 extracted PNG assets
 database/
  schema.sql               Supplied PostgreSQL schema
  seed-june-2011.sql       Supplied PostgreSQL seed data
  master.schema.json       Supplied JSON Schema
 source-package/            Original Gemini complete-package contents
 docs/                      Data status and handoff documentation
```

## Database status

The SQL schema and seed are preserved in `database/`, but the web app does **not** connect to a live database yet. The current first milestone reads the master JSON and saves practice responses locally in the browser. A server-side API and Supabase/PostgreSQL connection are a later milestone. Never put database passwords or Supabase service-role keys in frontend code or `VITE_` environment variables.

## Import into Google AI Studio / Gemini

Use the repository or ZIP as the starting codebase. Begin with `GEMINI_HANDOFF_PROMPT.md`. Ask Gemini to inspect the project before modifying it, run `npm test` and `npm run build`, and report actual test results. Keep all original data files intact. The AI should fix implementation issues without “correcting” question text or inventing answers.

## Source and review policy

- `public/data/CSIR-MS-2011-JUNE-MASTER.json` is the app's data source and is copied unchanged from Gemini's supplied master.
- `source-package/` holds the extracted files from the full original package for traceability.
- `original-delivery-archives/` preserves the two uploaded ZIP files exactly.
- The 22 original primary scan JPGs and 23 comparison images were not included in the delivered ZIP; see `docs/SOURCE_FILE_LIMITATIONS.md`.
- A question or visual that has not received human verification must stay marked as pending.
- The official answer key is unavailable in the supplied package. Do not infer correctness or mark options as correct.
- Do not publish scanned paper assets publicly unless you have permission to do so. Create a **private GitHub repository** by default.

## Roadmap for Gemini

1. Confirm this June 2011 app builds and works end-to-end on desktop and mobile breakpoints.
2. Add an explicit human-review workflow for the 24 open verification issues and all pending transcription/assets.
3. Add a secure backend and connect the supplied PostgreSQL schema/seed.
4. Add an import pipeline for later CSIR NET papers that validates each paper against the JSON Schema.
5. Add exam selection, paper/session metadata, and tests for all added papers.

Do not proceed to the multi-year import until the June 2011 first milestone is stable.
