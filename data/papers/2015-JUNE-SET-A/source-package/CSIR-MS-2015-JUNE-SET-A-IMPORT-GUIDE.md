# CSIR-UGC NET Mathematical Sciences — June 2015 — Set A
## Website & Database Import Guide

### 1. Package Architecture & Bilingual Pairing

This dataset separates question text by language while pairing every question across languages via a single canonical `id` (`2015-JUNE-A-Q001` through `2015-JUNE-A-Q120`):

| File | Purpose | Exposure Policy |
| :--- | :--- | :--- |
| `CSIR-MS-2015-JUNE-SET-A-ENGLISH.json` | 120 English questions (`answer: null`) | Safe for client exam payload |
| `CSIR-MS-2015-JUNE-SET-A-HINDI.json` | 120 Hindi questions (`answer: null`, UTF-8 Devanagari) | Safe for client exam payload |
| `CSIR-MS-2015-JUNE-SET-A-VISUAL-ASSETS.zip` | 4 raw-pixel PNG diagrams shared across `en` and `hi` | Safe for client static hosting |
| `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY.json` | 120 answers mapped to `question_id` | **Keep server-side during active exams** |
| `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY-REVIEW.json` | Answer-key audit & bold-revision flags | Internal / admin review |
| `CSIR-MS-2015-JUNE-SET-A-MASTER.schema.json` | JSON Schema Draft 2020-12 validator | CI/CD & ingestion validation |
| `CSIR-MS-2015-JUNE-SET-A-SCHEMA.sql` | Relational DDL (PostgreSQL & SQLite compatible) | Backend RDBMS setup |
| `CSIR-MS-2015-JUNE-SET-A-SEED.sql` | Complete transactional SQL seed (tested in SQLite) | Backend RDBMS import |
| `CSIR-MS-2015-JUNE-SET-A-SOURCE-MANIFEST.json` | Provenance for all 30 booklet images + answer key image | Audit & traceability |
| `CSIR-MS-2015-JUNE-SET-A-VALIDATION.json` | Full automated bilingual & answer-key integrity report | QA sign-off |
| `CSIR-MS-2015-JUNE-SET-A-HUMAN-REVIEW.xlsx` | Multi-sheet workbook for reviewer sign-off | Human QA workflow |

---

### 2. Security Requirement (Answer Key Protection)

> **CRITICAL SECURITY NOTICE:** Correct answers are intentionally excluded (`null`) from `CSIR-MS-2015-JUNE-SET-A-ENGLISH.json` and `CSIR-MS-2015-JUNE-SET-A-HINDI.json` and stored exclusively in `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY.json` (and the separate `answer_keys` / `answer_key_options` SQL tables).
>
> - **If deployed on a public static frontend** (where JSON files are bundled or fetched directly by the browser), **client-accessible answer files can be inspected** via browser DevTools or network requests. Static deployment is suitable only for self-practice / study modes where answer visibility is acceptable.
> - **For secure exam simulation or competitive testing**, store `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY.json` (or the `answer_keys` collection/tables) strictly on the server (e.g., Firebase Cloud Functions / Firestore Security Rules blocking client reads on `answer_keys`, or a protected REST API endpoint) and compute scores server-side on submission.

---

### 3. June 2015 Examination Marking Rules (Extracted from Cover `mathA_June2015.jpg`)

Do **not** hardcode rules from other exam years. Use the extracted June 2015 Set A rules:

- **Total Duration:** 180 minutes (`3:00 घंटे`)
- **Maximum Marks:** 200
- **Total Questions:** 120 (`20` Part A + `40` Part B + `60` Part C)
- **Authoritative Language:** English (Cover Instruction 11: in case of discrepancy in the Hindi version, the English version is authoritative)

| Section | Printed Questions | Max Attemptable | Marks (Correct) | Negative Marks (Wrong) | Question Type | Partial Credit |
| :--- | :---: | :---: | :---: | :---: | :--- | :---: |
| **Part A** (`PART 'A'` / `भाग 'A'`) | Q001–Q020 (20) | First **15** answered | `+2.00` | `-0.50` | Single-choice MCQ | No |
| **Part B** (`PART 'B'` / `भाग 'B'`) | Q021–Q060 (40) | First **25** answered | `+3.00` | `-0.75` | Single-choice MCQ | No |
| **Part C** (`PART 'C'` / `भाग 'C'`) | Q061–Q120 (60) | First **20** answered | `+4.75` | `0.00` | One-or-more-correct MCQ | No |

*Attempt Cap Enforcement (Cover Instruction 1):* If a candidate answers more than 15 questions in Part A, 25 in Part B, or 20 in Part C, evaluate **only the first** 15, 25, and 20 answered questions in numerical order per section.

---

### 4. Scoring Engine Logic (`evaluation_mode`)

Each record in `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY.json` specifies an explicit `evaluation_mode` and numeric string `correct_options` (`"1"`, `"2"`, `"3"`, `"4"`):

1. **`SINGLE_EXACT`** (All Part A questions; Part B except Q031):
   - Correct if `selected_options.length === 1` and `selected_options[0] === correct_options[0]`.
2. **`ANY_ONE_OF_ACCEPTED_OPTIONS`** (Part B `2015-JUNE-A-Q031`, printed in bold as `1&2`):
   - Part B allows a single selection per question; full credit (`+3.00`) is awarded if `selected_options.length === 1` and `correct_options.includes(selected_options[0])` (i.e., either `"1"` **OR** `"2"`).
3. **`ALL_REQUIRED_NO_PARTIAL_CREDIT`** (All 60 Part C questions `Q061`–`Q120`):
   - Full credit (`+4.75`) is awarded **only if** the sorted set of `selected_options` exactly equals `correct_options`. No partial credit and `0.00` negative marking for incorrect attempts.

---

### 5. Importing Into Your Stack

#### A. Relational Database (SQLite / PostgreSQL)
```bash
# SQLite
sqlite3 csir_june_2015.db < CSIR-MS-2015-JUNE-SET-A-SCHEMA.sql
sqlite3 csir_june_2015.db < CSIR-MS-2015-JUNE-SET-A-SEED.sql

# PostgreSQL
psql -d your_db -f CSIR-MS-2015-JUNE-SET-A-SCHEMA.sql
psql -d your_db -f CSIR-MS-2015-JUNE-SET-A-SEED.sql
```

#### B. Firebase Firestore (Recommended Collection Layout)
- `exams/CSIR-MS-2015-JUNE-A` — Exam metadata & marking rules (`allow read: if true;`)
- `exams/CSIR-MS-2015-JUNE-A/questions_en/{question_id}` — Import `questions[]` from `CSIR-MS-2015-JUNE-SET-A-ENGLISH.json` (`allow read: if true;`)
- `exams/CSIR-MS-2015-JUNE-A/questions_hi/{question_id}` — Import `questions[]` from `CSIR-MS-2015-JUNE-SET-A-HINDI.json` (`allow read: if true;`)
- `exam_answer_keys/CSIR-MS-2015-JUNE-A/answers/{question_id}` — Import `answers[]` from `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY.json` (**Lock down with `allow read: if false;` in Firestore Rules; read only from Cloud Functions / Admin SDK during grading**, or expose only post-submission per selected practice mode)
- Static assets (Firebase Storage / `public/assets/2015-june-a/`): Unzip `CSIR-MS-2015-JUNE-SET-A-VISUAL-ASSETS.zip` and resolve `question.visual_asset_ids[i]` directly to `/assets/2015-june-a/{asset_filename}`.

#### C. Math Rendering
- Mathematical expressions use standard LaTeX delimiters (`$...$`), ready for KaTeX or MathJax rendering in both English and Hindi (UTF-8 Devanagari).

---

### 6. Pre-Production Human QA Checklist

Before flipping `human_verification_complete` to `true`:
1. Open `CSIR-MS-2015-JUNE-SET-A-HUMAN-REVIEW.xlsx` and review the **34** open question-level items and **3** answer-key items (`AK-REV-001` source provenance, `AK-REV-002` Q031 bold `1&2`, `AK-REV-003` Q038 bold `4`).
2. Confirm whether missing printed page 2 (`mathA_June2015(1).jpg`) is needed for verbatim English cover instructions (`REV-MASTER-001`).
3. Verify the 4 PNG crops visually against their original page scans.
