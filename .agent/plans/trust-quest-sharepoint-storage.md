# Trust Quest participant persistence and progress processing

## Status

Source reviewed on 2026-12-05 at `d62d433`. SharePoint storage, deterministic Map content, activity persistence, badge processing, leaderboard, Trust Equation, and selectable facilitator cohorts are implemented. This is a code-state reference with remaining verification items, not a claim that hosted behavior has been tested. Participant self-enrollment and lazy quest creation from the original plan are no longer implemented.

## Objective

Deliver a durable, participant-scoped Trust Quest experience in which launch context resolves the correct participant and 13-week quest, Bingo and Challenge activity survives refreshes, calculated journey state stays consistent, and badge awards are evaluated immediately after every activity update.

### Product terminology

- Normal navigation, activity controls, toasts, and facilitator metrics use **Map** and **Map tile**. Some configuration/load diagnostics still name the underlying Bingo Squares list; complete removal of visible Bingo terminology is not implemented.
- Existing data-model entities, generated TypeScript identifiers, persisted rule keys, and API fields retain their Bingo names for backward compatibility (for example, `BingoSquare`, `BingoCompletion`, `BingoCount`, and `BingoPattern`).

## Observed implementation behavior

- Trust Quest remains a single-page React application with Home, Map, Challenges, and Journey; Facilitator is visible only to the signed-in user's Facilitator-role record.
- The active journey is identified by `startDate`, `endDate`, and the resolved email. Shared invitation links omit email and use login; an optional legacy launch email currently takes precedence over login.
- Power Apps launch values are read from `getContext().app.queryParams`; browser query parameters remain a local-development fallback.
- Context keys are lowercased and string values trimmed; browser fallback uses `email`, `startDate`, and `endDate`.
- Context loading must finish before missing-parameter guidance is shown, avoiding false errors during iframe initialization.
- A deterministic seed is calculated from lowercase email, start date, and end date and drives the participant’s stable Map assignment.
- The Map assignment is generated from the currently available, valid Bingo Square table rows using a deterministic seeded randomization; the same seed and same source-row set always produce the same tile selection and positions.
- The 13-week program week is calculated from the quest dates, clamped to weeks 1–13.

## Data model and ownership

### Participant

- Stores participant name, email, program dates, deterministic seed input, current level key, role, and status. The adapter defaults missing level/status to Explorer/NotStarted; enrollment creation does not explicitly set them.
- Email matching is case-insensitive.
- Missing participant records block progress saves with contact-the-facilitator guidance; normal page loading and activity do not create participants.
- Facilitator New Quest reuses matching participants or creates missing records after refreshing existing data. Create payloads omit role, level, and status; the adapter defaults missing role to Participant.
- Derive a readable participant name from the email prefix for new facilitator-created records.

### Participant Quest

- Represents one participant’s activity within one date-bounded Trust Quest journey.
- Stores quest name, participant lookup, seed input, start date, end date, and active status. New names include the participant name followed by `Trust Quest` and the start date.
- Resolve the quest first by participant plus seed input, then by participant plus matching start/end dates as a compatibility fallback.
- Facilitator New Quest creates missing date-bounded enrollments. Activity attempted without a quest is rejected rather than creating one lazily.
- Scope every Bingo Completion, Challenge Completion, and Badge Award to the Participant Quest rather than only to the Participant.

### Program definitions

- Bingo Square stores title, description, category, difficulty, Weight, and Equation Component; no assignment entity or column is required for seeded Map generation.
- Every valid Bingo Square row is eligible for selection, and table records remain the sole source of normal Map tile content.
- Weekly Challenge stores week number, title, and description.
- Badge stores display name, rule type, numeric threshold where applicable, and Bingo pattern key where applicable.
- Definition records are shared; participant activity records are participant-quest-specific.

### Activity records

- Bingo Completion links Participant, Participant Quest, and Bingo Square and stores completion date.
- Challenge Completion links Participant, Participant Quest, and Weekly Challenge and stores completion date plus optional reflection notes.
- Badge Award links Participant, Participant Quest, and Badge and stores award date.
- Client refetch/reuse checks and pending/awarded guards reduce duplicate writes. Source-level uniqueness and concurrent-session behavior still require verification.

## Launch and initialization flow

1. Initialize the Power Apps context and load launch parameters.
2. Fall back to browser query parameters only when a corresponding context value is absent.
3. Resolve email from the optional launch override or signed-in UPN; only dates are required query parameters. User-context loading/errors gate onboarding when no email override is supplied.
4. Load participants and quests; find the case-insensitive email match. List hooks run during onboarding, but progress writes require loaded enrollment.
5. Resolve the Participant Quest by participant/seed, then dates. The adapter corrects legacy dates exactly one day behind the dates in seed input.
6. Require an existing participant and quest before enabling progress saves; missing enrollment shows guidance without creating records.
7. Enrollment is created through the role-gated New Quest workflow, not activity handlers. Its shared link contains only dates; its end-date default/minimum is 12 weeks (84 days), covering 13 weekly dates.
8. If required dates or resolved email are genuinely absent, show concise guidance and do not attempt progress writes.
9. Surface loading, success, and recoverable error states through readable UI and rich-color toasts.

## Participant calculations

- Bingo completion count excludes the free center square.
- Challenge completion count is the number of completed weekly challenges for the active Participant Quest.
- Participant Map progress is marked assigned-card squares, excluding the center, divided by 24. Leaderboard/report rows instead count distinct persisted square IDs for each quest.
- Challenge progress is completed challenges divided by 13.
- Badge progress is earned badges divided by available badge definitions.
- Journey progress is `45% Bingo + 40% Challenges + 15% Badges`, clamped to 100%.
- Journey level is selected from Trailhead, Base Camp, Ridge Walker, Pathfinder, Trail Guide, and Summit Leader using the calculated progress bands.
- The Home tab shows current level, progress percentage, current week, earned badge count, current challenge, and earned badge chips.
- Week 1 welcome copy explains that the journey is beginning; weeks 2–13 use the continuing-progress message.
- Home includes a descending current-date-cohort leaderboard using the same 45/40/15 weighting, with participant name as a tie-breaker.
- Journey displays the weighted Map Trust Quotient `(Credibility + Reliability + Intimacy) / Self-Orientation`; see [the equation plan](add-trust-equation-to-journey.md) for current scoring and configuration caveats.

## Map behavior

- Load the available Bingo Square records before generating the Map; do not mix in hard-coded fallback squares.
- Produce a deterministic pseudo-random ordering from the participant seed, select the first 24 unique Bingo Square records, and place them around the fixed free center tile in a 5×5 Map.
- Changing the participant seed must produce a different deterministic selection/order when the source pool permits it; refreshing with the same seed and unchanged source rows must reproduce the same Map.
- Make generation independent of the table service’s return order so the same logical source-row set does not reshuffle merely because records arrive in a different sequence.
- If fewer than 24 valid Bingo Square rows are available, use every available unique row once and leave the remaining non-center positions visibly blank; never repeat rows and never substitute local fallback content.
- Blank positions are disabled, have no help action, cannot create completion records, and do not count toward progress or pattern achievements.
- The center tile is always marked and cannot be toggled or persisted as a completion.
- Clicking or keyboard-activating a populated normal tile toggles its internal Bingo Completion record.
- The question-mark help control opens tile details only and must never toggle the parent tile.
- The top title/help strip and lower completion button are sibling regions, so help is not nested inside the completion handler and does not require the original parent-event guards.
- The question-mark control uses `cursor-help`. Category-specific artwork, a 50%-transparent title strip, and a transparent lower area become a solid green checked lower area on completion; the free tile has separate artwork.
- Completing or clearing a tile must calculate badge eligibility from the immediate post-update Map state, not stale query data.
- Detect Single Line, Four Corners, X Pattern, and Full Card achievements from fixed Map positions; blank positions cannot satisfy a pattern.

## Challenge behavior

- Display challenges in ascending week-number order.
- Each Challenge offers optional reflection notes and a complete/uncomplete action.
- Creating a completion persists the current note text with its completion date.
- On refresh or data reload, populate each Challenge note from its persisted Challenge Completion.
- Completing or clearing a Challenge must calculate badge eligibility from the immediate post-update Challenge count, not stale query data.
- Preserve entered local notes when a recoverable save error occurs.
- Notes on an existing completion are saved on blur through a per-completion promise queue. Dirty local notes survive reloads within the quest; changing quests clears local notes. Uncompletion waits for a queued note save before deleting the completion.

## Badge rule processing

Evaluate loaded Badge definitions after Map or Challenge changes and when loaded participation state becomes available, allowing eligible missing awards to be retried. No enabled/disabled badge filter exists. Use post-update state in activity handlers. Internal badge rule keys retain their existing Bingo-based data-model names; the adapter also normalizes Map Count/Map Pattern aliases.

### Rule type: Bingo Count

- Compare the number of persisted completed Bingo squares, excluding the free center square, to the badge threshold.
- Earn when `bingoCount >= threshold` and the threshold is numeric and greater than zero.

### Rule type: Challenge Count

- Compare the active quest’s completed Challenge count to the badge threshold.
- Earn when `challengeCount >= threshold` and the threshold is numeric and greater than zero.

### Rule type: Bingo Pattern

- Calculate completed patterns from the post-update Bingo index set.
- Supported pattern keys are `SingleLine`, `FourCorners`, `XPattern`, and `FullCard`.
- Earn when the Badge pattern key exactly matches a completed pattern.

### Rule type: Overall Progress

- For rule evaluation, calculate activity completion as `round(((bingoCount + challengeCount) / 37) * 100)`, where 37 is 24 Bingo squares plus 13 Challenges.
- Earn when the calculated percentage is greater than or equal to a numeric, positive badge threshold.

### Award integrity

- Never create a second Badge Award for the same Participant Quest and Badge.
- Seed the in-memory awarded-ID guard from persisted Badge Awards and update it before each asynchronous create to prevent rapid duplicate submissions.
- If award creation fails, remove that badge from the temporary guard so a later update can retry.
- Continue evaluating all other newly earned badges and show a success toast for each award.

## Facilitator calculations

- Calculate totals from persisted activity records: participants, Challenge completion rate, Badge Awards, and Bingo Completions.
- Badge chart counts are grouped by Badge.
- Analytics are filtered to the selected start/end-date cohort. Default to the launch cohort if present, otherwise the cohort with the latest start date.
- Include cohort weekly participation, badge counts, and a reporting-only participant table with Map, Challenge, badge, and overall progress. The Home leaderboard remains scoped to launch dates rather than the reporting selection.
- Cohort-wide analytics require an authorized facilitator check and appropriate data-source permissions.

## Data-source migration

- All eight entities use the configured SharePoint connection in the app-local `power.config.json`; `databaseReferences` is empty and generated `HAS_IN_MEMORY_TABLES` is false.
- Nine data-source aliases represent eight lists because Bingo Squares also has a single-choice-schema alias. Map/badge reads preserve connector shapes through the Power Apps data client in the adapter; other operations use generated hooks.
- Preserve generated model/service/hook usage; regenerate the data layer after schema or connection changes instead of manually editing generated files.
- The retained generated in-memory banner is hidden by the false source flag; do not delete generic SDK provider modules simply because they mention Dataverse or in-memory storage.
- Signed-in UPN identifies shared-link participants and facilitator roles. Legacy email override validation remains unresolved; see [the access-control plan](add-participant-access-controls.md).

## Error handling and concurrency

- Disable or safely serialize writes while the relevant mutation is pending to avoid duplicate activity records.
- Missing participants or quests show enrollment guidance and prevent activity saves; facilitator enrollment is the recovery path.
- New Quest stops at the first failed invitee, identifies the email, and retains earlier writes. A later submission refreshes/reuses records; no transactional rollback or per-person results table exists.
- Failed writes must display a specific error, leave the UI recoverable, and avoid falsely marking an item complete.

## Accessibility and interaction requirements

- Map tiles remain keyboard-operable with Enter and Space.
- The help button has an accessible label naming its tile.
- Help dialogs expose the tile title and description without nesting invalid interactive controls.
- Buttons use real handlers; no empty actions.
- Toasts use semantic Sonner variants and `<Toaster richColors />`.
- Preserve semantic theme tokens; AAA contrast remains an acceptance requirement to measure, not a verified result of this source review.

## Verification scenarios

1. Launch with valid Power Apps query parameters and confirm no false missing-parameter error appears while context loads.
2. Launch with browser query parameters and confirm the development fallback works.
3. Launch with no existing Participant and confirm enrollment guidance, disabled progress actions, and no auto-creation; then enroll through New Quest and verify record reuse on resubmission.
4. Load at least 24 Bingo Square rows and confirm the Map contains 24 unique table-backed tiles plus the fixed free center.
5. Refresh with the same seed and unchanged Bingo Square rows and confirm selection and positions are identical.
6. Change the seed and confirm the Map selection/order changes deterministically.
7. Return the same Bingo Square rows in a different service order and confirm the generated Map remains unchanged.
8. Provide fewer than 24 valid rows and confirm the remaining non-center positions are blank, disabled, and excluded from progress and patterns.
9. Confirm no hard-coded fallback tile appears and no duplicate Bingo Square is selected.
10. Attempt a Map save with no Participant Quest and confirm it is blocked without creating a quest or completion.
11. Attempt a Challenge save with no Participant Quest and confirm it is blocked; after facilitator enrollment, confirm normal saving works.
12. Click the Map question mark and confirm the dialog opens without changing completion state; verify the help cursor.
13. Complete and uncomplete a Map tile and confirm persisted state and post-update badge evaluation.
14. Complete a Challenge with notes, refresh, and confirm completion plus notes reload.
15. Uncomplete a Challenge and confirm counts and UI update without deleting unrelated notes in local state.
16. Verify the internal Bingo Count badge rule at, below, and above its threshold.
17. Verify Challenge Count badges at, below, and above their threshold.
18. Verify each supported internal Bingo Pattern badge rule against its exact Map pattern.
19. Verify Overall Progress badges use 24 Map tiles plus 13 Challenge activities and the configured threshold.
20. Trigger multiple qualifying badges in one update and confirm each is awarded once.
21. Repeat updates after earning a badge and confirm no duplicate Badge Award is created.
22. Simulate an award failure and confirm a later activity update can retry it.
23. Refresh or start a new browser session and confirm participant progress, notes, and badges survive through the configured SharePoint connector.
24. Verify two participants in the same program see separate activity.
25. Verify one participant in different date-bounded quests sees separate activity.
26. Verify facilitator totals match stored records for the selected cohort/journey.
27. For future code changes, run `bun run typecheck`, `bun run lint`, and `bun run build` from `apps/trust-quest`; verify hosted context, consent, and writes separately. This plan-only review does not certify those checks or publish the app.
28. Verify shared links, 84-day date rules, role visibility, partial enrollment failure/retry, leaderboard ordering, equation behavior, and legacy-email identity handling against their focused plans.

## Relevant implementation files

- [Page](../../apps/trust-quest/src/pages/index.tsx): launch/enrollment resolution, calculations, activity handlers, badge processing, New Quest, and tab UI.
- [SharePoint adapter](../../apps/trust-quest/src/lib/sharepoint-adapter.ts): domain mapping and connector operations.
- [Launch hook](../../apps/trust-quest/src/hooks/use-launch-parameters.ts) and [user hook](../../apps/trust-quest/src/hooks/use-user.ts): host context.
- [Generated layer](../../apps/trust-quest/src/generated): regenerate rather than hand-edit.
- [App configuration](../../apps/trust-quest/power.config.json): current connection references; use the CLI from this app folder.
- [Legacy data model](../../data-model/full-data-model.json) and [import guide](../../imports/microsoft-lists/import-guide.txt): migration/provisioning references, not proof of the live connector schema.
- [Product overview](../../docs/overview.md): still describes lazy enrollment, personalized invitations, and a 13-week end-date offset, unlike current code. Reconcile after confirming intended product rules; do not silently change runtime behavior during plan maintenance.

## Prerequisites and open deployment items

- Verify live SharePoint permissions, connector consent, list column types, and lookup targets. Connection/site/list references are already configured; do not re-register them as an unfinished migration.
- Define participant and facilitator permission groups with the site owner.
- Confirm whether Badge rule keys and pattern keys are choice values or plain text in the production source.
- Add source-level unique constraints where supported; retain client-side duplicate guards as defense in depth.
- Verify paging/filtering for large lists: the adapter currently loads unfiltered lists without explicit paging, so complete reporting and duplicate detection are not guaranteed by the source review.
- Resolve the legacy-email identity and product-overview discrepancies in the focused plans before treating all original acceptance criteria as complete.
