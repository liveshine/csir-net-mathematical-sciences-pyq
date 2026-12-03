# June 2011 data status

This status is based on the supplied `CSIR-MS-2011-JUNE-VALIDATION.json` and the matching master JSON/package contents. It describes the AI-generated package validation, not independent human certification.

| Item | Supplied status |
|---|---:|
| Questions | 120 |
| Unique question IDs | 120 |
| Options | 480 |
| Primary source images | 22 |
| Comparison source images | 23 |
| Visual assets | 24 (20 question/option assets + 4 reference-table crops) |
| Question/option visual links | 20 |
| Verification issue records | 24 |
| Human-verified questions | 0 |
| Human-verified visual assets | 0 |
| Official answer key | Unavailable |
| Overall validation | `ALL_CHECKS_PASSED_NEEDS_HUMAN_REVIEW` |

## Important unresolved conditions

- The 24 issue records remain documented. Review `source-package/CSIR-MS-2011-JUNE-VALIDATION.json` and the `Verification Issues` sheet in the supplied workbook for details.
- Six visual crops are explicitly reported as extracted but needing review: Q004 stem images/option figures and Q019 option figures. Do not present them as human-verified.
- The question text and option data are preserved from the delivered master. A structural validation pass is not proof that every transcription is visually perfect.
- No answer key is included. The app intentionally does not show correctness or compute marks.
- The old static HTML preview is retained only as an original deliverable and is not used as the app shell.

## Data-change policy

If an issue is resolved later, retain the original reading, corrected reading, source evidence, reviewer identity/date and reason in a separate audit trail. Do not erase or silently normalize the original text.
