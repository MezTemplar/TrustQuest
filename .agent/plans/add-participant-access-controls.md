# Participant identity and facilitator access controls

## Status

Source reviewed on 2026-12-05 at `d62d433`. Role-based facilitator visibility and enrollment-gated participation are implemented. The original signed-in-email mismatch gate is **not implemented**. This review records code state, not hosted access validation.

## Implemented behavior

- The generated Participant model has an **optional** `roleKey` choice with Participant and Facilitator values. The adapter maps a missing role to Participant.
- Read the signed-in user through `useUser()` and match the trimmed, lowercase UPN to Participants for facilitator authorization.
- Show the Facilitator tab and its contents only for the matching Facilitator-role record. Reporting can select any existing date cohort, defaulting to the launch cohort when available, otherwise the latest start date.
- Shared links require `startDate` and `endDate`; email defaults to the signed-in UPN. An optional legacy launch `email` still takes precedence over that UPN for participant selection and seed generation.
- Progress saves require loaded participants/quests and an existing participant plus matching quest. Missing enrollment produces contact-the-facilitator guidance; normal participant activity does not create either record.
- The New Quest workflow creates missing participants and enrollments, as documented in [its plan](add-facilitator-new-quest.md).

## Outstanding identity decision

- No comparison blocks a legacy launch email that differs from the signed-in UPN, and no mismatch modal exists. Do not describe this as completed link-owner validation.
- When a launch email is supplied, onboarding does not wait for or include errors from `useUser()`; when it is absent, login loading/errors gate participation.
- Facilitator visibility uses the signed-in user's role independently of the participant selected by a legacy email parameter; mismatched links do not explicitly hide it.
- Decide whether to remove legacy email overrides or validate them against login. If retained with validation, restore an explicit blocking state and verify that no activity or badge writes occur on mismatch.
- SharePoint permissions remain a deployment requirement; hiding a tab is not a replacement for data-source authorization.

## Verification still required

- Verify login-based shared links, trimmed/case-insensitive matching, missing UPN, missing dates, and context/list loading or errors.
- Verify existing enrollment permits saves and missing participant/quest prevents them without auto-creation.
- Verify Participant, missing-role, unresolved-user, and Facilitator tab visibility, including cohort selection.
- After the legacy-email decision is implemented, verify mismatch behavior explicitly rather than assuming the original modal exists.
- Confirm Map, Challenge notes, badge processing, and quest scoping remain intact. Use the existing typecheck, lint, and build scripts for code changes; hosted access checks remain separate.

## Implementation references

- [Page identity and participation state](../../apps/trust-quest/src/pages/index.tsx)
- [Signed-in user hook](../../apps/trust-quest/src/hooks/use-user.ts)
- [Launch-parameter hook](../../apps/trust-quest/src/hooks/use-launch-parameters.ts)
- [Participant model](../../apps/trust-quest/src/generated/models/trust-questparticipants-model.ts) and [adapter](../../apps/trust-quest/src/lib/sharepoint-adapter.ts); regenerate platform-owned files for schema changes rather than editing them.
