# CSIR NET Mathematical Sciences — June 2011: Production Import & Integration Guide

## 1. Package Contents

| # | Filename | Purpose |
| :--- | :--- | :--- |
| 1 | `CSIR-MS-2011-JUNE-MASTER.json` | Complete normalized JSON master database (120 questions, 480 options, 24 visual assets, 45 source image records, 24 verification issues, 120 cross-verification records). |
| 2 | `CSIR-MS-2011-JUNE-MASTER.schema.json` | JSON Schema (Draft 2020-12) for automated CI/CD validation of `MASTER.json`. |
| 3 | `CSIR-MS-2011-JUNE-SCHEMA.sql` | Non-destructive PostgreSQL / Supabase DDL (`CREATE TABLE IF NOT EXISTS`, FKs, UNIQUE constraints, JSONB, indexes). |
| 4 | `CSIR-MS-2011-JUNE-SEED.sql` | Idempotent PostgreSQL / Supabase seed script (`ON CONFLICT DO NOTHING`) for the full June 2011 paper. |
| 5 | `CSIR-MS-2011-JUNE-VISUAL-ASSETS.zip` | 24 direct lossless PNG crops from the original primary scan images (`assets/*.png`) + `manifest.json`. |
| 6 | `CSIR-MS-2011-JUNE-HUMAN-REVIEW.xlsx` | 8-sheet Excel QA workbook with live formulas, conditional formatting, dropdowns, and sign-off checklist. |
| 7 | `CSIR-MS-2011-JUNE-EXAM-PREVIEW.html` | Standalone mobile-friendly HTML mock-exam interface with KaTeX math rendering and embedded PNG figures. |
| 8 | `CSIR-MS-2011-JUNE-IMPORT-GUIDE.md` | This integration and deployment guide. |
| 9 | `CSIR-MS-2011-JUNE-VALIDATION.json` | Automated validation report verifying all 120 questions, visual assets, SQL parity, and data-integrity rules. |
| 10 | `CSIR-MS-2011-JUNE-COMPLETE-PACKAGE.zip` | Single distribution archive bundling all files above and visual assets. |

---

## 2. Source Authority & Preservation Policy

- **Authoritative Primary Source:** 22 original CSIR June 2011 booklet scans (`june-2011-que-paper.jpg` through `june-2011-que-paper(21).jpg`). Original filenames are preserved verbatim and never mixed with comparison filenames.
- **Secondary Comparison Source:** 23 independent Examrace PDF scans (`CSIR-NET-Mathematical-Sciences-Solved-Paper-June-2011(1).jpg` through `(23).jpg`) used strictly for cross-verification. Six comparison option-order swaps (Q007, Q008, Q015, Q020, Q029, Q053) were rejected in favor of primary booklet order.
- **No Silent Corrections:** Original booklet printing errors (e.g., Q048 `k constants`, Q068 missing upper sum limit, Q070 `dense in R`, Q072 `1 <= i, j <= b`, Q084 `identify element`, Q096 blank RHS, Q100 omitted `phi(zeta)`, Q101 `g omega_1^2`, Q102 missing `=`, Q103 `x >= 0`, Q120 `E(X(t)=1)` / `Var(X(t)=1)`) are preserved verbatim and tracked in `verification_issues`.
- **Missing Metadata & Official Answer Key:** Examination date (`null`), shift (`unknown`), and official CSIR answer key (`UNAVAILABLE`) were not established by the source images and are explicitly marked missing. No answer keys, solutions, or fabricated scores exist in this package.
- **Human Verification:** All 120 questions and 24 visual assets are marked `human_verified: false` (`PENDING_HUMAN_VERIFICATION`). Do not flip `human_verified` to `true` until a human examiner inspects and approves each record in `CSIR-MS-2011-JUNE-HUMAN-REVIEW.xlsx`.

---

## 3. PostgreSQL / Supabase Import

### Option A: Supabase SQL Editor (Browser / Mobile)
1. Open your Supabase project -> **SQL Editor** -> **New Query**.
2. Paste and run `CSIR-MS-2011-JUNE-SCHEMA.sql`. Confirm `COMMIT` succeeds.
3. Open a new query, paste and run `CSIR-MS-2011-JUNE-SEED.sql`.
4. Verify imported counts:
```sql
SELECT 'papers' AS tbl, COUNT(*) FROM papers
UNION ALL SELECT 'exam_rules', COUNT(*) FROM exam_rules
UNION ALL SELECT 'source_sets', COUNT(*) FROM source_sets
UNION ALL SELECT 'source_images', COUNT(*) FROM source_images
UNION ALL SELECT 'sections', COUNT(*) FROM sections
UNION ALL SELECT 'visual_assets', COUNT(*) FROM visual_assets
UNION ALL SELECT 'questions', COUNT(*) FROM questions
UNION ALL SELECT 'options', COUNT(*) FROM options
UNION ALL SELECT 'question_visual_assets', COUNT(*) FROM question_visual_assets
UNION ALL SELECT 'verification_issues', COUNT(*) FROM verification_issues
UNION ALL SELECT 'cross_verification_records', COUNT(*) FROM cross_verification_records;
```
Expected counts: `1, 5, 2, 45, 6, 24, 120, 480, 20, 24, 120`.

### Option B: `psql` CLI
```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f CSIR-MS-2011-JUNE-SCHEMA.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f CSIR-MS-2011-JUNE-SEED.sql
```

### Visual Asset Hosting (Supabase Storage / Firebase Storage / Static CDN)
1. Unzip `CSIR-MS-2011-JUNE-VISUAL-ASSETS.zip`.
2. Upload the `assets/` directory to your public storage bucket (e.g., `csir-pyq-assets/2011-june/assets/`).
3. Resolve each asset URL from `visual_assets.relative_path` (`assets/<asset_id>.png`) or `manifest.json`.

---

## 4. Firebase Firestore / Web App Import (Google AI Studio Compatible)

If importing `CSIR-MS-2011-JUNE-MASTER.json` into Firebase Firestore:
- Store `paper`, `exam_rules`, `sections`, and `audit_summary` under `papers/CSIR-MS-2011-JUNE`.
- Write each object in `questions[]` as a document under `papers/CSIR-MS-2011-JUNE/questions/{question_id}` (each document is self-contained with `options[]`, `visual_assets[]`, and verification metadata).
- Write `verification_issues[]` under `papers/CSIR-MS-2011-JUNE/verification_issues/{issue_id}`.
- Render LaTeX inline delimiters `\(...\)` and display delimiters `\[...\]` using KaTeX (`auto-render`) or MathJax v3.

---

## 5. Using the Standalone Mobile Exam Preview

- Open `CSIR-MS-2011-JUNE-EXAM-PREVIEW.html` directly in any phone or desktop browser (Chrome, Safari, Firefox, Edge). No server or paid service is required.
- All 20 question/option PNG crops are embedded directly as lossless base64 PNG data URIs so diagrams, graphs, and tables render immediately even from local device storage.
- Session answers, marked-for-review flags, and the verified 3:00:00 countdown timer persist automatically in `localStorage`.

---

## 6. Future Official Answer Key Integration

When an official CSIR NET June 2011 Mathematical Sciences answer key is obtained:
1. Create a dedicated `official_answer_keys` table referencing `questions(question_id)` with `official_source_reference` and `correct_option_labels JSONB`.
2. Update `papers.official_answer_key_available = TRUE` and `questions.official_answer_status = 'AVAILABLE'`.
3. Never alter original transcribed question wording or option labels when attaching an answer key.
