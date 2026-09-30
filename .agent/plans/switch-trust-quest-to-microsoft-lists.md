# Switch Trust Quest to Microsoft Lists

## Objective

Replace the app’s eight Dataverse data sources with the migrated OneDrive-hosted Microsoft Lists while preserving participant enrollment, quest progress, Map behavior, challenges, badge awards, and facilitator analytics.

## Microsoft Lists

- `Trust-Quest-participants`
- `Trust-Quest-participant-quests`
- `Trust-Quest-bingo-squares`
- `Trust-Quest-weekly-challenges`
- `Trust-Quest-badges`
- `Trust-Quest-bingo-completions`
- `Trust-Quest-challenge-completions`
- `Trust-Quest-badge-awards`

## Data entities

- Participant
- Participant Quest
- Bingo Square
- Weekly Challenge
- Badge
- Bingo Completion
- Challenge Completion
- Badge Award

## Planned changes

- Register the OneDrive/SharePoint location and all eight renamed lists as the app’s production data sources.
- Replace the current Dataverse table references with Microsoft Lists references in the project data configuration.
- Map each existing entity to its corresponding renamed list without changing user-facing terminology or workflows.
- Preserve Microsoft List lookup relationships among participants, quests, squares, challenges, badges, completions, and awards.
- Regenerate the typed models, services, and hooks from the connected list schemas rather than manually changing generated files.
- Adapt app calls only where Microsoft Lists expose identifiers, lookup values, dates, choices, or mutations differently from Dataverse.
- Remove obsolete Dataverse references after all eight list-backed operations are verified.
- Update the project overview to identify Microsoft Lists in OneDrive as the durable storage provider.

## Behavior that stays the same

- Single-page experience with Home, Map, Challenges, Journey, and Facilitator tabs.
- Launch context based on `email`, `startDate`, and `endDate`.
- Automatic participant enrollment and lazy Participant Quest creation.
- Deterministic 24-tile Map selection plus the fixed free center tile.
- Completion toggles, reflection notes, progress calculations, levels, and badge rules.
- Participant-quest scoping and cohort-scoped facilitator analytics.
- Existing visual design, accessibility behavior, and user-facing Map terminology.

## Connection and schema prerequisites

- Obtain the OneDrive/SharePoint site URL that owns the lists.
- Obtain the list GUID for each of the eight renamed lists.
- Confirm every required column’s internal name and data type; display names alone are insufficient for connector mapping.
- Confirm each lookup column targets the intended renamed list and returns both the target item ID and title.
- Confirm choice values exactly match the app’s current keys for status, level, category, difficulty, badge rule type, and badge pattern.
- Confirm users of the app have read/write access to all eight lists.

## Verification

- Load participants, Map definitions, weekly challenges, badges, quests, completions, and awards from Microsoft Lists.
- Create a missing participant and confirm exactly one item is written to `Trust-Quest-participants`.
- Create a Participant Quest and confirm its Participant lookup is valid.
- Complete and clear a Map tile and verify its three lookups and completion date.
- Complete and clear a weekly challenge, save notes, refresh, and verify persistence.
- Earn a badge and confirm its Badge, Participant, and Participant Quest lookups without duplicate awards.
- Confirm existing migrated records restore progress, notes, badges, and cohort analytics.
- Confirm no runtime request still targets Dataverse.
- Run full project validation with zero TypeScript, lint, schema, or SDK errors.
