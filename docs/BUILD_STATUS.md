# Build verification status

- Dataset/schema/asset checks (`node scripts/check-data.mjs`): **passed** (byte-for-byte match with `source-package/CSIR-MS-2011-JUNE-MASTER.json`, 120 questions, 480 options, 24 PNG assets verified on disk, 24 unresolved verification issues preserved, no answer key or fabricated correct-answer flags).
- Unit and React integration tests (`npm test` via Vitest + React Testing Library): **passed** (persistence across refresh, timer deadline preservation, expiry auto-submit, corrupted storage recovery, Part A/B/C and Unit I–IV filtering, boundary navigation, single-select/multi-select, Clear Response, Mark for Review, and June 2011 `FIRST_N_EVALUATED` over-attempt policy).
- Production build (`npm run build` via Vite): **passed**.
- Headless Chromium browser checks (`playwright-cli`): **passed** across desktop (1440×900) and mobile Android widths (360px, 390px, 430px), verifying real reload persistence, Part C unit navigation, diagram rendering, wide KaTeX equations, palette drawer open/close, and zero horizontal overflow or button overlap.

A GitHub Actions workflow is included at `.github/workflows/ci.yml` to install dependencies and run `npm test` and `npm run build` on pushes and pull requests (Node.js 20).
