# Add participant identity and facilitator access controls

## Objective

Ensure each game link can only be used by its intended signed-in user and restrict facilitator analytics to participants explicitly assigned the Facilitator role.

## Data model

- Update **Participant** with a required Role choice containing `Participant` and `Facilitator`.
- Preserve all existing entities, relationships, Map/Bingo persistence, badge rules, and quest calculations.
- Assign `Participant` when the app automatically creates a missing participant record.
- Existing facilitator records must be assigned `Facilitator`; existing records without a role are treated as participants until updated.
- Regenerate the generated Participant model, validation, hooks, and services after the schema change.

## Identity validation

- Load the signed-in Microsoft user through the existing user-context hook on the `/` route.
- Normalize both the launch `email` parameter and `user.userPrincipalName` by trimming and comparing case-insensitively.
- Wait until both launch parameters and signed-in user context have finished loading before deciding whether access is valid.
- When the emails match, continue the existing participant lookup, automatic participant creation, quest initialization, Map, Challenge, Journey, badge, and facilitator flows.
- When the emails do not match, open a modal dialog with the exact message: “This game link is for a different user. Please contact the facilitator for your personal game link.”
- Keep the mismatch dialog open as the access-blocking state and prevent participant creation, quest creation, progress writes, badge processing, and access to game content for the mismatched link.
- Preserve the current missing-parameter guidance when the launch email or required journey dates are absent.
- If signed-in user context cannot be loaded, show a clear access-validation error and do not initialize or mutate participant data.

## Facilitator visibility

- Resolve authorization from the signed-in user’s matching Participant record, not from an untrusted query parameter alone.
- Show the Facilitator tab and its content only when that Participant record has the `Facilitator` role.
- Hide the Facilitator tab entirely for Participant-role users, records with no role, users whose identity is unresolved, and mismatched game links.
- Keep Home, Map, Challenges, and Journey unchanged for valid Participant-role and Facilitator-role users.
- Keep existing facilitator calculations scoped to the active program date range.

## Verification

- Confirm an exact email match and a case-only email difference both allow normal access.
- Confirm a different signed-in email opens the blocking modal with the exact requested message and causes no participant or activity writes.
- Confirm a missing participant is created with the Participant role only after identity validation succeeds.
- Confirm a Facilitator-role record sees the Facilitator tab and current cohort analytics.
- Confirm Participant-role, missing-role, mismatched, and unresolved users do not see the Facilitator tab.
- Confirm missing launch parameters retain the existing guidance without triggering participant creation.
- Confirm all existing Map, Challenge, note restoration, badge processing, and quest-scoping behavior remains intact.
- Run full project validation with zero TypeScript, lint, schema, or SDK errors.

## Relevant areas

- **Participant** data model and regenerated data layer.
- `/` route identity gate, participant initialization, tabs, and facilitator authorization.
- Existing signed-in user and launch-parameter hooks.
- Project overview and existing detailed Trust Quest plan, updated to reflect role-based facilitator access and link validation.
