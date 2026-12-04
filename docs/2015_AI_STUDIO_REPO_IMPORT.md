# Upload June 2015 Set A data to this repository (no ZIP upload to AI Studio)

Google AI Studio does not need to accept a ZIP. It should read the extracted files directly from the connected GitHub repository.

## Current state

The folder exists, but the 2015 data files are **not yet in GitHub**. The previous commit added documentation only. Do not tell AI Studio that the 2015 data is already present.

## Android upload steps

1. Open the Android Files app and locate `CSIR-MS-2015-JUNE-SET-A-COMPLETE-PACKAGE.zip`.
2. Extract it. Do not edit or rename the extracted files.
3. Open the private GitHub repository in Chrome.
4. Navigate to `data/papers/2015-JUNE-SET-A/source-package/`.
5. Use **Add file → Upload files** and select the extracted files. Upload the files inside the extracted folder, not the ZIP.
6. Create `data/papers/2015-JUNE-SET-A/assets/` and upload the four PNG files from the extracted `visual_assets/` folder plus `asset_manifest.json`.
7. Keep `CSIR-MS-2015-JUNE-SET-A-HUMAN-REVIEW.xlsx` in `source-package/`.
8. Commit the uploads to a separate branch if possible, then open a PR to `main`.

## Required final files

At minimum, these must exist as individual files in GitHub:

- `CSIR-MS-2015-JUNE-SET-A-ENGLISH.json`
- `CSIR-MS-2015-JUNE-SET-A-HINDI.json`
- `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY.json`
- `CSIR-MS-2015-JUNE-SET-A-ANSWER-KEY-REVIEW.json`
- `CSIR-MS-2015-JUNE-SET-A-MASTER.schema.json`
- `CSIR-MS-2015-JUNE-SET-A-SCHEMA.sql`
- `CSIR-MS-2015-JUNE-SET-A-SEED.sql`
- `CSIR-MS-2015-JUNE-SET-A-SOURCE-MANIFEST.json`
- `CSIR-MS-2015-JUNE-SET-A-VALIDATION.json`
- `CSIR-MS-2015-JUNE-SET-A-HUMAN-REVIEW.xlsx`
- `CSIR-MS-2015-JUNE-SET-A-IMPORT-GUIDE.md`
- `visual_assets/asset_manifest.json`
- `visual_assets/2015-JUNE-A-Q003-FIG01.png`
- `visual_assets/2015-JUNE-A-Q004-FIG01.png`
- `visual_assets/2015-JUNE-A-Q013-FIG01.png`
- `visual_assets/2015-JUNE-A-Q014-FIG01.png`

The `batches/` folder contains three batches of language-specific extraction/review/manifests. Preserve these too if available; they are useful audit provenance but are not needed by the runtime app once the final merged data has been validated.

## After upload

Connect AI Studio to this same repository. Tell it to read `AI_STUDIO_HANDOFF_2015.md` and this guide. It must verify the file paths actually exist before starting integration.
