# Fix Power Apps launch parameters

## Problem

The participant launch values are present in the outer `apps.powerapps.com/play` URL, but the embedded code app reads its iframe URL through React Router. Power Apps exposes launch values to code apps through `getContext().app.queryParams`, so `email`, `startDate`, and `endDate` are currently reported as missing.

## Changes

- Read Power Apps launch parameters from the initialized app context instead of relying only on React Router search parameters.
- Preserve browser query-string values as a local-development fallback.
- Wait for context loading before showing the missing-parameters message or error toast, preventing a false error during initialization.
- Normalize parameter lookup so the supplied `email`, `startDate`, and `endDate` values generate the deterministic seed and participant welcome state.
- Keep the existing URL format, seed algorithm, Dataverse progress behavior, and single-page layout unchanged.

## Verification

- Validate the app with the provided Power Apps launch URL parameter shape.
- Confirm the participant welcome message and seed appear after context initialization.
- Confirm a genuinely missing launch value still produces the existing required-parameters guidance.
- Run full project and Power Apps SDK validation.
