# Trust Quest

Trust Quest is a 13-week corporate learning experience that helps participants build trust faster, lead better, and multiply trust through weekly challenges, interactive Trust Map, badges, and a mountain-themed progress journey.

## Users

- Participants use the app to track their trust level, complete map actions, finish weekly challenges, add notes, and earn badges.
- Facilitators are identified from the signed-in user's Participant role, then use the protected dashboard to monitor cohorts and create new quests.

## Experience

The app uses an executive-friendly Appalachian trail visual direction: evergreen forests, mountain blue ridgelines, summit sky accents, moss details, morning fog surfaces, sunrise gold highlights, and clean dashboard layouts. Map tiles use category-specific artwork with a 50%-transparent title and help strip at the top and a fully transparent completion area below. Completed tiles show a centered checkmark on a solid green lower area. The center Free tile uses its own artwork. Journey displays the component boxes as Credibility + Reliability + Intimacy above a fraction bar, with Self-Orientation centered below. Map Trust Quotient is (Credibility + Reliability + Intimacy) ÷ Self-Orientation. For each component, p is the fraction of available positive Map weight completed: Credibility, Reliability, and Intimacy use 1 + 9 × p^0.7, while Self-Orientation uses 10 − 9 × p^0.7 based on Low Self-Orientation activities. All variables stay between 1 and 10, so the denominator never reaches zero and the quotient ranges from 0.3 to 30. Progress bars show weighted activity completion; this is a Map activity metric, not a personal assessment.

## Core scenarios

- A participant opens the home screen, sees their current week, level, progress percentage, badges, active challenge, and a descending leaderboard of current-quest participants based on map, challenge, and badge progress; the Journey tab includes the weighted Map Trust Quotient across Credibility, Reliability, Intimacy, and Self-Orientation, plus earned badge details.
- A participant completes Trust Map squares and unlocks line, four-corners, X-pattern, and full-card achievements; each completion advances its configured Equation Component according to its positive Weight.
- A participant marks weekly challenges complete and records optional reflection notes.
- A facilitator selects any date-bounded quest cohort, defaulting to the current launch cohort when available, then reviews aggregate completion, weekly participation, badge counts, map statistics, and a reporting-only participant progress table.
- Next to Change end date, Copy link to quest copies the selected reporting cohort's shared invitation URL and confirms success or reports clipboard errors. Links use `startDate`, with `endDate` included only to distinguish cohorts sharing a start date.
- Next to the reporting cohort selector, facilitators can change the cohort end date using a calendar. Shortening and extending are allowed with the existing 12-week minimum; dates that would merge another cohort are disabled. Saving updates all cohort enrollments and their participant records, preserving seeds and progress. Partial connector failures are reported and can be retried from the open calendar.
- The Facilitator tab is hidden from participant-role users. Facilitators can select existing participants or enter new email addresses, choose a start date with an automatically suggested 13-week end date, extend the end date when needed, create missing participant records, and copy a personalized invitation link for each person.
- The app automatically creates a missing participant enrollment and initializes the participant’s date-bounded quest when progress is first saved, naming it `Trust Quest — YYYY-MM-DD` with the quest start date for clear sorting and differentiation.
- Map and Challenge updates are stored against that quest, restore Challenge notes on return, and immediately evaluate Map Count, Challenge Count, Map Pattern, and Overall Progress badge rules.
- Facilitator metrics are scoped to the selected program date range so separate cohorts remain distinct.
- All eight Trust Quest entities persist through the configured Microsoft Lists connection; generated SharePoint hooks and services handle participant, quest, completion, challenge, and badge reads and writes.

## Deterministic content

Participant content uses a repeatable seed based on lower-case email, program start date, and program end date. The Map deterministically shuffles the valid records currently available in the Bingo Squares table, selects 24 unique tiles, and keeps their positions stable across refreshes regardless of source return order. If fewer than 24 valid records are available, remaining positions stay blank and disabled.

Invitation links require only `startDate`; the participant is resolved from the signed-in email (or the optional `email` launch parameter). The matching enrollment supplies the current end date and saved Map seed, so changing the end date does not invalidate the link or move Map tiles. Legacy links with `endDate` remain supported to distinguish enrollments sharing a start date; ambiguous start-only links report an enrollment error. The saved quest end date controls progress editing and cohort reporting.
