# June 2015 Set A — data status and integration notes

## Source package

The user supplied a complete package ZIP, a separate visual-assets ZIP and a human-review workbook. The complete package contains English/Hindi question data, a separate answer key, schema and SQL files, review/validation/manifest files, four PNG crops and all three batches' outputs.

The extracted files are provided separately to Google AI Studio in `CSIR-NET-AI-STUDIO-HANDOFF.zip`. Import them into this repository under `data/papers/2015-JUNE-SET-A/`; do not assume the files are already in GitHub.

## Dataset counts

| Item | Count |
|---|---:|
| English questions | 120 |
| Hindi questions | 120 |
| Matching bilingual IDs | 120 |
| Answer-key records | 120 |
| Part A / Part B / Part C | 20 / 40 / 60 |
| Supplied PNG crops | 4 |
| Question-level review rows | 34 |
| Answer-key review rows | 3 |

English status: 109 transcribed-unverified, 11 needs human review, zero verified.

Hindi status: 91 transcribed-unverified, 29 needs human review, zero verified.

No records should be marked human-verified without checking the original source.

## Answer key

The supplied document calls itself a “FINAL ANSWER KEY”, but does not explicitly label itself “Official”. Preserve its stated provenance and do not assert independent official authentication.

- Q031: Part B accepts option 1 OR option 2; it is not a multi-select question requiring both.
- Q038: option 4 is printed bold/revised; preserve this provenance.
- Part C uses all-required/no-partial-credit evaluation.
- No worked solutions are supplied.

Keep answer-key data out of candidate-facing question files. A public static frontend cannot protect a downloaded answer JSON.

## Visual assets and original scans

Four small PNG crops exist for Q003/Q004/Q013/Q014, approximately 190–215 px wide. They are not HD. The 30 original question scans and original answer-key scan were not included in the supplied package. Do not claim to recrop from unavailable scans or upscale these and label them HD.

## Printed page 2 clarification

The user clarified that printed page 2 (`mathA_June2015(1).jpg`) is a rough-work page, not a question page. Its absence does not make the question database incomplete. Record this clarification in the audit/review documentation. Do not ask for page 2 or flag missing question content.

## June 2015 rules

- 180 minutes; 200 marks.
- Part A: 20 questions, maximum 15 evaluated, +2 correct, −0.5 wrong, single-select.
- Part B: 40 questions, maximum 25 evaluated, +3 correct, −0.75 wrong, single-select with Q031 accepted alternatives.
- Part C: 60 questions, maximum 20 evaluated, +4.75 correct, no negative marking, one-or-more correct, all-required/no partial credit.
- Only the first prescribed number per part is evaluated when over-attempted. Do not invent whether “first” means printed order or response-entry order if the source does not say.

## Format difference from June 2011

June 2011 is a single master JSON. June 2015 has separate English and Hindi JSON files plus a separate answer-key file. Section labels, question structures and asset references differ. Preserve both raw formats and normalize them through adapters.
