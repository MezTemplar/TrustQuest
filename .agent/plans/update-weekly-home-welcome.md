# Weekly Home welcome

## Status

Source reviewed on 2026-12-05 at `d62d433`. Both weekly messages are implemented in the page header. No further copy change is pending; browser/hosted verification was not run in this review.

## Implemented behavior

- Week 1: “Welcome, <name>. Your 13-week Appalachian Trail journey is just beginning. Explore the tabs below and complete this week’s challenge to start making progress.”
- Weeks 2–13: “Welcome, <name>. You’re making progress. Explore the tabs below to review this week’s challenge and continue your journey.”
- Use the enrolled participant's name, falling back to a name derived from the resolved email.
- Calculate the week from enrolled quest dates, falling back to launch dates. Clamp to 1–13; dates before the start show week 1 and dates at/after the end show week 13.
- Onboarding messages take precedence over welcome copy: loading, login/enrollment load errors, missing dates, missing signed-in email, and missing enrollment.
- Dates are required; email can come from login. The deterministic seed remains displayed when required launch values are available. Navigation and progress behavior are unchanged by the welcome copy.

## Verification still required

- Confirm the exact messages and name at week 1, week 2, week 13, and before/after the quest dates.
- Confirm onboarding guidance overrides welcome text and missing enrollment does not auto-create records.
- Confirm date-only shared links resolve the signed-in participant and seed correctly.
- Use existing typecheck/lint/build scripts if code is changed; this plan-only update does not require a build or Power Apps publication.

## Implementation reference

- [Page header, onboarding, and week calculation](../../apps/trust-quest/src/pages/index.tsx)
