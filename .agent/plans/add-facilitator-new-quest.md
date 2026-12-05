# Facilitator access controls and New Quest

## Status

Source reviewed on 2026-12-05 at `d62d433`. The workflow is implemented with existing-participant selection, manual email entry, and a shared cohort link. The original directory-picker and personalized-link design is superseded by the current implementation; hosted behavior has not been verified in this review.

## Implemented behavior

- Match the signed-in Power Apps user's trimmed, lowercase UPN to Participants; expose the Facilitator tab only when that record has `roleKey === 'Facilitator'`.
- Show New Quest at the bottom of the Facilitator tab. Select existing participants or add validated email addresses; normalize and deduplicate emails and allow removal.
- Suggest an end date **12 weeks (84 days)** after the start, representing 13 weekly dates. Allow extensions; reject shorter ranges and incomplete submissions.
- Disable the create action while submitting. Refetch participants and quests before sequential enrollment.
- Reuse participants by normalized email or create missing records with a name derived from the email prefix. The create payload omits role, level, and status; the adapter treats a missing role as Participant.
- Reuse a quest by participant plus seed input, falling back to matching dates. New quest names include the participant name followed by `Trust Quest` and the start date.
- Use lowercase email and normalized start/end dates in each participant's seed input.
- Generate **one shared link** containing only `startDate` and `endDate`. Hosted links use the app/environment IDs from Power Apps context; local links use the current browser URL. Old query parameters and hashes are cleared.
- Display the shared URL with a working copy control and success summary. Shared-link participants are resolved from their Power Apps login and must already be enrolled.
- Keep all persistence in the SharePoint adapter. No Office 365 Users connector is configured or needed for this implementation.

## Remaining checks and decisions

- The current minimum is 12 weeks, not the original 13-week date offset. Confirm this scheduling rule before changing it.
- [Product overview](../../docs/overview.md) still describes personalized links and a 13-week end-date suggestion; reconcile it with the shared-link and 84-day implementation after the product decision.
- Enrollment stops at the first error and identifies the failing email. Earlier writes remain committed, no link is displayed on failure, and later invitees are not processed. Verify recovery by resubmission; do not assume per-person result reporting or transactional rollback.
- Refetch-and-reuse checks are client-side duplicate defenses, not source-level uniqueness or protection against concurrent facilitators.
- Follow [the access-control plan](add-participant-access-controls.md) for the remaining legacy-email identity decision.

## Verification still required

- Check role visibility, email normalization, duplicate selection, 84-day default/minimum, extensions, and missing inputs.
- Verify participant/quest reuse, partial-failure retry, shared hosted/local links without `email`, clipboard failure feedback, and login-based enrollment resolution.
- For future code changes, run `bun run typecheck`, `bun run lint`, and `bun run build` from `apps/trust-quest`; verify hosted connector consent and writes separately. Do not publish without an explicit request.

## Implementation references

- [Page and enrollment workflow](../../apps/trust-quest/src/pages/index.tsx)
- [SharePoint adapter](../../apps/trust-quest/src/lib/sharepoint-adapter.ts)
- [Power Apps configuration](../../apps/trust-quest/power.config.json)
