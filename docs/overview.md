# Trust Quest

Trust Quest is a 13-week corporate learning experience that helps participants build trust faster, lead better, and multiply trust through weekly challenges, interactive Trust Map, badges, and a mountain-themed progress journey.

## Users

- Participants use the app to track their trust level, complete map actions, finish weekly challenges, add notes, and earn badges.
- Facilitators are identified from the signed-in user's Participant role, then use the protected dashboard to monitor cohorts and create new quests.

## Experience

The app uses an executive-friendly Appalachian trail visual direction: evergreen forests, mountain blue ridgelines, summit sky accents, moss details, morning fog surfaces, sunrise gold highlights, and clean dashboard layouts.

## Core scenarios

- A participant opens the home screen, sees their current week, level, progress percentage, badges, active challenge, and a descending leaderboard of current-quest participants based on map, challenge, and badge progress; the Journey tab includes a weighted 1–10 Trust score across Credibility, Reliability, Intimacy, and Low Self-Orientation, plus earned badge details.
- A participant completes Trust Map squares and unlocks line, four-corners, X-pattern, and full-card achievements; each completion advances its configured Equation Component according to its positive Weight.
- A participant marks weekly challenges complete and records optional reflection notes.
- A facilitator selects any date-bounded quest cohort, defaulting to the current launch cohort when available, then reviews aggregate completion, weekly participation, badge counts, map statistics, and a reporting-only participant progress table.
- The Facilitator tab is hidden from participant-role users. Facilitators can select existing participants or enter new email addresses, choose a start date with an automatically suggested 13-week end date, extend the end date when needed, create missing participant records, and copy a personalized invitation link for each person.
- The app automatically creates a missing participant enrollment and initializes the participant’s date-bounded quest when progress is first saved, naming it `Trust Quest — YYYY-MM-DD` with the quest start date for clear sorting and differentiation.
- Map and Challenge updates are stored against that quest, restore Challenge notes on return, and immediately evaluate Map Count, Challenge Count, Map Pattern, and Overall Progress badge rules.
- Facilitator metrics are scoped to the selected program date range so separate cohorts remain distinct.
- All eight Trust Quest entities persist through the configured Microsoft Lists connection; generated SharePoint hooks and services handle participant, quest, completion, challenge, and badge reads and writes.

## Deterministic content

Participant content uses a repeatable seed based on lower-case email, program start date, and program end date. The Map deterministically shuffles the valid records currently available in the Bingo Squares table, selects 24 unique tiles, and keeps their positions stable across refreshes regardless of source return order. If fewer than 24 valid records are available, remaining positions stay blank and disabled.
