# Trust Quest participant persistence and progress processing

## Objective

Deliver a durable, participant-scoped Trust Quest experience in which launch context resolves the correct participant and 13-week quest, Bingo and Challenge activity survives refreshes, calculated journey state stays consistent, and badge awards are evaluated immediately after every activity update.

### Product terminology

- All user-facing UI copy uses **Map** and **Map tile**; no visible label, instruction, status, toast, accessibility label, or facilitator metric uses the word “Bingo.”
- Existing data-model entities, generated TypeScript identifiers, persisted rule keys, and API fields retain their Bingo names for backward compatibility (for example, `BingoSquare`, `BingoCompletion`, `BingoCount`, and `BingoPattern`).

## Confirmed product behavior

- Trust Quest remains a single-page React application with five tabs: Home, Map, Challenges, Journey, and Facilitator.
- The active journey is identified by the launch values `email`, `startDate`, and `endDate`.
- Power Apps launch values are read from `getContext().app.queryParams`; browser query parameters remain a local-development fallback.
- Parameter lookup is normalized for the Power Apps lowercase keys (`email`, `startdate`, `enddate`) and browser camel-case keys (`email`, `startDate`, `endDate`).
- Context loading must finish before missing-parameter guidance is shown, avoiding false errors during iframe initialization.
- A deterministic seed is calculated from lowercase email, start date, and end date and drives the participant’s stable Map assignment.
- The Map assignment is generated from the currently available, valid Bingo Square table rows using a deterministic seeded randomization; the same seed and same source-row set always produce the same tile selection and positions.
- The 13-week program week is calculated from the quest dates, clamped to weeks 1–13.

## Data model and ownership

### Participant

- Stores participant name, email, program dates, deterministic seed input, current level key, and active status.
- Email matching is case-insensitive.
- If no matching participant exists after launch context and participant data finish loading, create one automatically on initial page load.
- Prevent repeated creation attempts during the same load while allowing a failed request to be retried.
- Derive a readable participant name from the email prefix when no profile name is available.

### Participant Quest

- Represents one participant’s activity within one date-bounded Trust Quest journey.
- Stores quest name, participant lookup, seed input, start date, end date, and active status.
- Resolve the quest first by participant plus seed input, then by participant plus matching start/end dates as a compatibility fallback.
- If an activity is attempted before a quest exists, create the Participant Quest and continue the requested save against the newly created record.
- Scope every Bingo Completion, Challenge Completion, and Badge Award to the Participant Quest rather than only to the Participant.

### Program definitions

- Bingo Square stores title, description, category, and difficulty; no additional data-model entity or assignment column is required for seeded Map generation.
- Every valid Bingo Square row is eligible for selection, and table records remain the sole source of normal Map tile content.
- Weekly Challenge stores week number, title, and description.
- Badge stores display name, rule type, numeric threshold where applicable, and Bingo pattern key where applicable.
- Definition records are shared; participant activity records are participant-quest-specific.

### Activity records

- Bingo Completion links Participant, Participant Quest, and Bingo Square and stores completion date.
- Challenge Completion links Participant, Participant Quest, and Weekly Challenge and stores completion date plus optional reflection notes.
- Badge Award links Participant, Participant Quest, and Badge and stores award date.
- Enforce or emulate uniqueness for participant enrollment, participant quest, Bingo completion, Challenge completion, and Badge Award records.

## Launch and initialization flow

1. Initialize the Power Apps context and load launch parameters.
2. Fall back to browser query parameters only when a corresponding context value is absent.
3. Do not initialize participant data until all three required values are present.
4. Load participants and find the case-insensitive email match.
5. If absent, create the participant automatically with active status and the current journey dates/seed input.
6. Resolve the Participant Quest for that participant and launch combination.
7. The quest may be created lazily on the first Bingo or Challenge update; activity handlers must wait for creation and then continue.
8. If required launch values are genuinely absent, show concise guidance and do not attempt writes.
9. Surface loading, success, and recoverable error states through readable UI and rich-color toasts.

## Participant calculations

- Bingo completion count excludes the free center square.
- Challenge completion count is the number of completed weekly challenges for the active Participant Quest.
- Bingo progress is completed persisted squares divided by 24.
- Challenge progress is completed challenges divided by 13.
- Badge progress is earned badges divided by available badge definitions.
- Journey progress is `45% Bingo + 40% Challenges + 15% Badges`, clamped to 100%.
- Journey level is selected from Trailhead, Base Camp, Ridge Walker, Pathfinder, Trail Guide, and Summit Leader using the calculated progress bands.
- The Home tab shows current level, progress percentage, current week, earned badge count, current challenge, and earned badge chips.
- Week 1 welcome copy explains that the journey is beginning; weeks 2–13 use the continuing-progress message.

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
- Guard the parent click and keyboard handlers against events originating within the help control, in addition to stopping propagation on the control when needed.
- Apply `cursor-help` to the question-mark control.
- Completing or clearing a tile must calculate badge eligibility from the immediate post-update Map state, not stale query data.
- Detect Single Line, Four Corners, X Pattern, and Full Card achievements from fixed Map positions; blank positions cannot satisfy a pattern.

## Challenge behavior

- Display challenges in ascending week-number order.
- Each Challenge offers optional reflection notes and a complete/uncomplete action.
- Creating a completion persists the current note text with its completion date.
- On refresh or data reload, populate each Challenge note from its persisted Challenge Completion.
- Completing or clearing a Challenge must calculate badge eligibility from the immediate post-update Challenge count, not stale query data.
- Preserve entered local notes when a recoverable save error occurs.

## Badge rule processing

Evaluate all enabled Badge definitions every time a Map tile or Challenge completion changes. Use the post-update state and award every newly satisfied badge. Internal badge rule keys retain their existing Bingo-based data-model names.

### Rule type: Bingo Count

- Compare the number of persisted completed Bingo squares, excluding the free center square, to the badge threshold.
- Earn when `bingoCount >= threshold`.

### Rule type: Challenge Count

- Compare the active quest’s completed Challenge count to the badge threshold.
- Earn when `challengeCount >= threshold`.

### Rule type: Bingo Pattern

- Calculate completed patterns from the post-update Bingo index set.
- Supported pattern keys are `SingleLine`, `FourCorners`, `XPattern`, and `FullCard`.
- Earn when the Badge pattern key exactly matches a completed pattern.

### Rule type: Overall Progress

- For rule evaluation, calculate activity completion as `round(((bingoCount + challengeCount) / 37) * 100)`, where 37 is 24 Bingo squares plus 13 Challenges.
- Earn when the calculated percentage is greater than or equal to the badge threshold.

### Award integrity

- Never create a second Badge Award for the same Participant Quest and Badge.
- Seed the in-memory awarded-ID guard from persisted Badge Awards and update it before each asynchronous create to prevent rapid duplicate submissions.
- If award creation fails, remove that badge from the temporary guard so a later update can retry.
- Continue evaluating all other newly earned badges and show a success toast for each award.

## Facilitator calculations

- Calculate totals from persisted activity records: participants, Challenge completion rate, Badge Awards, and Bingo Completions.
- Badge chart counts are grouped by Badge.
- Analytics must ultimately be filtered by the selected cohort/journey so historical programs do not mix.
- Cohort-wide analytics require an authorized facilitator check and appropriate data-source permissions.

## Data-source migration

- Current generated hooks/services may use in-memory tables for development; production persistence should use the configured SharePoint or Dataverse-backed tables without changing UI behavior.
- If SharePoint is selected, establish connections for Participants, Participant Quests, Bingo Squares, Bingo Completions, Weekly Challenges, Challenge Completions, Badges, and Badge Awards.
- Preserve generated model/service/hook usage; regenerate the data layer after schema or connection changes instead of manually editing generated files.
- Remove the in-memory data banner only after every required entity is connected to durable storage.
- Use Microsoft user object ID/UPN as stronger participant identity keys when the production source exposes them, while retaining launch-email compatibility.

## Error handling and concurrency

- Disable or safely serialize writes while the relevant mutation is pending to avoid duplicate activity records.
- A missing participant during initialization is not fatal; create it automatically.
- A participant still being created should produce an informational retry message rather than a misleading “no participant record found” error.
- A missing Participant Quest on interaction is recoverable; create it and resume the action.
- Failed writes must display a specific error, leave the UI recoverable, and avoid falsely marking an item complete.

## Accessibility and interaction requirements

- Map tiles remain keyboard-operable with Enter and Space.
- The help button has an accessible label naming its tile.
- Help dialogs expose the tile title and description without nesting invalid interactive controls.
- Buttons use real handlers; no empty actions.
- Toasts use semantic Sonner variants and `<Toaster richColors />`.
- Maintain semantic theme tokens and AAA-compatible foreground/muted-foreground contrast.

## Verification scenarios

1. Launch with valid Power Apps query parameters and confirm no false missing-parameter error appears while context loads.
2. Launch with browser query parameters and confirm the development fallback works.
3. Launch with no existing Participant and confirm exactly one Participant is created automatically.
4. Load at least 24 Bingo Square rows and confirm the Map contains 24 unique table-backed tiles plus the fixed free center.
5. Refresh with the same seed and unchanged Bingo Square rows and confirm selection and positions are identical.
6. Change the seed and confirm the Map selection/order changes deterministically.
7. Return the same Bingo Square rows in a different service order and confirm the generated Map remains unchanged.
8. Provide fewer than 24 valid rows and confirm the remaining non-center positions are blank, disabled, and excluded from progress and patterns.
9. Confirm no hard-coded fallback tile appears and no duplicate Bingo Square is selected.
10. Click a Map tile with no Participant Quest and confirm the quest and internal Bingo Completion are created in sequence.
11. Click a Challenge with no Participant Quest and confirm the quest and completion are created in sequence.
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
23. Refresh or start a new browser session and confirm participant progress, notes, and badges survive when durable storage is enabled.
24. Verify two participants in the same program see separate activity.
25. Verify one participant in different date-bounded quests sees separate activity.
26. Verify facilitator totals match stored records for the selected cohort/journey.
27. Run full project validation and require zero TypeScript, lint, schema, or SDK errors.

## Relevant implementation files

- `apps/trust-quest/src/pages/index.tsx`: launch resolution, participant/quest initialization, calculations, activity handlers, badge processing, and tab UI.
- `apps/trust-quest/src/hooks/use-launch-parameters.ts`: Power Apps context query-parameter access.
- `apps/trust-quest/src/hooks/use-user.ts`: signed-in Microsoft user context.
- `apps/trust-quest/src/generated/`: generated models, hooks, validators, and services; regenerate rather than hand-edit.
- `data-model/full-data-model.json`: source schema managed only through data-model tools.
- `docs/overview.md`: update when storage architecture or user-visible capabilities change.

## Prerequisites and open deployment items

- Confirm the production persistence provider and connection references.
- Obtain target SharePoint list GUIDs/internal column names if SharePoint is used.
- Define participant and facilitator permission groups with the site owner.
- Confirm whether Badge rule keys and pattern keys are choice values or plain text in the production source.
- Add source-level unique constraints where supported; retain client-side duplicate guards as defense in depth.
