# Update weekly Home welcome

## Change

- Replace the current seed-and-date welcome copy on the `/` route with concise guidance based on the participant’s current week.
- Week 1: “Welcome, <name>. Your 13-week Appalachian Trail journey is just beginning. Explore the tabs below and complete this week’s challenge to start making progress.”
- Weeks 2–13: “Welcome, <name>. You’re making progress. Explore the tabs below to review this week’s challenge and continue your journey.”
- Continue using the existing participant display name and current-week calculation.
- Keep the loading state, missing-parameter guidance, seed generation, displayed seed, navigation tabs, and all progress behavior unchanged.

## Verification

- Confirm Week 1 displays the beginning-of-journey message with the participant name.
- Confirm Weeks 2–13 display the progress message with the participant name.
- Confirm loading and missing launch-parameter states still display their existing guidance.
- Run full project and Power Apps SDK validation.
