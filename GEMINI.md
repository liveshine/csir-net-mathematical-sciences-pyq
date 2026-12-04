# Project rules for Gemini

- Inspect `README.md` and `GEMINI_HANDOFF_PROMPT.md` before making changes.
- Treat `public/data/CSIR-MS-2011-JUNE-MASTER.json` and `source-package/` as source data; do not rewrite them without user approval.
- Never invent answers or claim human verification.
- Keep the app mobile-first and preserve all 120 question records, 480 options and 24 PNG assets.
- Run `npm test` and `npm run build` after relevant changes and report actual outcomes.
- Do not expose database secrets in frontend code.
- For June 2015, read `AI_STUDIO_HANDOFF_2015.md` and `docs/2015_AI_STUDIO_REPO_IMPORT.md`. Do not ask the user to attach a ZIP in AI Studio; the actual extracted data must first be uploaded to the documented repository folders. Verify that the files exist before integration.
