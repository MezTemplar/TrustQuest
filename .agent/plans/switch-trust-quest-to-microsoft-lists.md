# Microsoft Lists storage migration

## Status

Source reviewed on 2026-12-05 at `d62d433`. All eight entities are configured for SharePoint-backed Microsoft Lists, and the application uses the SharePoint adapter. Connection registration and adapter implementation are no longer pending. Hosted persistence and migrated-record validation have not been performed in this review.

## Configured entities

- Participants (`trustquestparticipants`)
- Participant Quests (`trustquestparticipantquests`)
- Bingo Squares (`trustquestbingosquares`, plus `trust_quest_bingo_squares` for the single-choice schema of the same list)
- Weekly Challenges (`trustquestweeklychallenges`)
- Badges (`trustquestbadges`)
- Bingo Completions (`trustquestbingocompletions`)
- Challenge Completions (`trustquestchallengecompletions`)
- Badge Awards (`trustquestbadgeawards`)

The nine configured aliases represent eight lists, not nine entities. The app-local configuration contains the SharePoint connection/site/list IDs, an empty `databaseReferences`, and the current Power Apps environment. Generated hooks report `HAS_IN_MEMORY_TABLES = false`. Generic Dataverse/in-memory SDK modules are not evidence of active app data sources and need not be deleted.

## Implemented mapping

- The page imports mapped domain hooks from `sharepoint-adapter.ts`, not generated services directly.
- Convert numeric SharePoint IDs to domain strings and back for writes; map primary text `name1`, choice fields, and lookup parents `{ id, name1 }`.
- Use generated hooks for normal list operations and mutations. Map definitions and badge definitions use the configured Power Apps data client inside the adapter to preserve connector field/choice shapes; no direct SharePoint REST or Graph calls are added.
- Normalize badge rule/pattern values, configured Map weights/components, and legacy quest dates that are exactly one day behind the seed dates.
- Keep generated files platform-owned. Refresh data sources with the CLI after schema changes, then update the adapter; do not hand-edit generated models/services/SDK code.

## Current experience to preserve

- Single-page Home, Map, Challenges, Journey, and role-gated Facilitator tabs.
- Context-based dates, optional legacy email, and login-based shared quest links.
- Facilitator-created enrollment; activity saves require an existing participant and quest rather than lazy creation.
- Deterministic 24-tile Map plus free center, disabled blanks, challenge notes, weighted journey/quotient, and badge rules.
- Quest-scoped activity, current-cohort leaderboard, and selectable-cohort facilitator reporting.

## Remaining deployment and verification work

- Confirm live list schemas, real Lookup columns, choice values, sharing, connector consent, and read/write permissions for intended users. CSV-created text columns are not substitutes for lookups; consult [the import guide](../../imports/microsoft-lists/import-guide.txt).
- Verify all eight reads and facilitator-created participant/quest writes against the configured host; then test Map/Challenge toggles, note saves/restoration, badge awards, migrated records, and cohort isolation.
- Confirm Map and badge connector schema overrides return the expected fields. Do not infer runtime correctness from configuration alone.
- List reads currently use unfiltered mapped list hooks without explicit paging in the adapter. Check server paging/filtering before relying on complete large-list cohort reports or duplicate detection.
- Keep client duplicate guards, but verify source-level uniqueness separately where supported.
- For code changes, run the existing typecheck, lint, and build scripts from `apps/trust-quest`. Change connections through `pac code add-data-source` / `pac code delete-data-source` there; do not invent connection IDs or publish without request.

## Implementation references

- [App configuration](../../apps/trust-quest/power.config.json)
- [SharePoint adapter](../../apps/trust-quest/src/lib/sharepoint-adapter.ts)
- [Generated hook source flags](../../apps/trust-quest/src/generated/hooks/index.ts)
- [Persistence and progress plan](trust-quest-sharepoint-storage.md)
