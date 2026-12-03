# Project rules for Gemini

- Inspect `README.md` and `GEMINI_HANDOFF_PROMPT.md` before making changes.
- Treat `public/data/CSIR-MS-2011-JUNE-MASTER.json` and `source-package/` as source data; do not rewrite them without user approval.
- Never invent answers or claim human verification.
- Keep the app mobile-first and preserve all 120 question records, 480 options and 24 PNG assets.
- Run `npm test` and `npm run build` after relevant changes and report actual outcomes.
- Do not expose database secrets in frontend code.
