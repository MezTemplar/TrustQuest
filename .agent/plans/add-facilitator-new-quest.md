# Add facilitator access controls and New Quest

## Goal

Restrict facilitator-only capabilities to authorized users and add a New Quest workflow that enrolls selected colleagues, creates their cohort records, and produces personalized invitation links.

## Access and identity

- Resolve the signed-in Power Apps user and match their email to the Trust Quest Participants list.
- Treat a participant record with the `Facilitator` role as authorized; all other users are participants.
- Show the Facilitator tab and its contents only to authorized facilitators.
- Keep Home, Map, Challenges, and Journey behavior unchanged for participants.
- Prevent facilitator-only controls from rendering while identity and role checks are loading or unresolved.

## Microsoft 365 directory

- Add and register the Office 365 Users connector (`shared_office365users`); no existing connection is currently available, so user consent and connection creation will be required during implementation.
- Use directory search by display name or email for a multi-select people picker.
- Show selected people as removable entries and prevent duplicate selections.
- Keep SharePoint as the persistence source for Trust Quest records.

## New Quest workflow

- Add a New Quest card at the bottom of the Facilitator tab.
- Include a Microsoft 365 people picker, start-date calendar, end-date calendar, validation feedback, and a Create participant links action.
- Auto-calculate the initial end date as 13 weeks after the selected start date.
- Allow the facilitator to extend the end date beyond 13 weeks for holidays or other schedule adjustments.
- Reject an end date earlier than the standard 13-week date and reject incomplete selections.
- Disable duplicate submissions while records are being created and report per-person failures clearly.

## Record creation

- For each selected directory user, reuse an existing participant matched by normalized email or create a new Participant with the `Participant` role.
- Create a Participant Quest for the selected date range when that participant does not already have the same cohort assignment.
- Store the same normalized email, start date, end date, and deterministic seed input used by the current participant experience.
- Make repeated submissions safe by avoiding duplicate participant and participant-quest records.

## Invitation output

- Generate one personalized invitation link per selected person after successful record creation.
- Build each link from the current app URL with `email`, `startDate`, and `endDate` query parameters.
- Display each participant name, email, and full copyable link in a results area.
- Provide working copy controls for individual links and a clear success summary.

## Data entities

- Participants
- Participant Quests

## Documentation and verification

- Update the project overview to document role-gated facilitator access, directory-based enrollment, date rules, and personalized links.
- Verify participant and facilitator views, role matching, directory search, 13-week defaulting, extended dates, duplicate prevention, record creation, link encoding, loading/error states, and responsive behavior.
- Run full project validation and connector SDK validation after implementation.
