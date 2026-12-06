# Exam patterns, eligibility and scoring

`shared/data/kb/examPatterns.ts` (identical in `frontend/` and `backend/`) is the
only place the mock-test screen gets its numbers. Components do not hardcode a
question count, duration, maximum mark or penalty.

## Patterns

| Pattern | Questions | Duration | Max marks | Correct | Incorrect | Unanswered | Sections |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `NEET_PG_2026` | 180 | 210 min | 720 | +4 | −1 | 0 | 5 × 36 questions / 42 min |
| `INI_CET_JAN_2027` | 200 | 180 min | 200 | +1 | −1/3 | 0 | 4 × 50 questions / 45 min |

Both are **reference configurations**. `reference.verifiedAgainstBulletin` is
`false` until the figures are checked against the current NBEMS or AIIMS
information bulletin; the UI shows a "Reference configuration" badge and the
basis text. Changing a pattern means adding a new versioned configuration, not
editing numbers in components.

`patternProblems()` asserts that section question counts and minutes sum to the
pattern totals and that `totalQuestions × correct` equals `maxMarks`; the tests
call it for every pattern.

## Eligibility

A question counts toward a paper only after:

1. **Structural validity** — id, text, at least two options, the correct option
   present, and an explanation of at least 20 characters.
2. **Deduplication** — by id and by normalised question text, so duplicates can
   never inflate a count.
3. **Mode provenance**:
   - `pyq-only` — `isVerifiedPyq()` only (official/verified-source, verified,
     recorded source).
   - `practice` — everything that is not a verified PYQ, labelled as practice.
   - `mixed` — both, verified first, with the composition reported.

`modeAvailability(mode, pattern, questions)` returns `required`, `available`,
`shortage`, `canStart`, provenance counts and a sentence stating what the numbers
support. A full-length paper starts only when `canStart` is true; the component
never slices a shorter paper and never pads or duplicates questions.

Current bank (measured, not asserted by hand): 29 questions, all `unverified`,
0 verified PYQs. Therefore `pyq-only` availability is 0 (shortage 180 / 200) and
`mixed` availability is 29 (shortage 151 / 171). Practice mode remains available.

## Scoring

`scoreAttempt(marks, maxMarks, counts)` and `scoreQuestions(marks, maxMarks,
questions, answers)` live in the same module. Scores are rounded to two decimals
so INI-CET's −1/3 penalty is exact enough to display (one correct and one wrong
is 0.67). Results report correct, incorrect, unanswered, attempted, accuracy
(correct ÷ attempted), score and percentage of maximum. Scores can be negative
after penalties; the percentage is therefore not clamped.
