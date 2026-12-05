# Power Apps launch parameters

## Status

Source reviewed on 2026-12-05 at `d62d433`. The context-based parameter fix is implemented. Shared quest links now need dates only; the original requirement for an email parameter is superseded. Hosted launch verification remains pending.

## Implemented behavior

- Keep the existing startup `initialize()` call in the app; `useLaunchParameters()` reads `getContext().app.queryParams` through React Query with one retry.
- Keep only string context values, trim them, and lowercase keys. The page reads `email`, `startdate`, and `enddate` from this normalized context.
- Fall back per value to React Router's `email`, `startDate`, and `endDate` browser parameters for local development.
- Require `startDate` and `endDate`. Email is optional and falls back to the signed-in UPN; a supplied legacy email still overrides login for participant selection.
- Wait for launch-context loading before missing-date guidance/toasts. When email is absent, onboarding also waits for user context.
- Normalize dates through `dateKey()` and seed the Map from lowercase email plus start/end dates.
- Keep the single-page Power Apps bundle and query-propagation Vite plugin. Persistence is SharePoint-backed, not Dataverse.

## Remaining checks

- Verify hosted mixed-case context keys, trimming, browser fallback, date-only shared links, and legacy email links.
- Confirm welcome/seed display only reflects resolved launch/enrollment state and missing dates do not trigger progress writes.
- Context failure is not an unconditional access block when browser values are available; it is appended to missing-date guidance. Check this fallback intentionally in hosted and local environments.
- Follow [the access-control plan](add-participant-access-controls.md) for legacy-email/login mismatch handling; parameter normalization does not validate link ownership.
- For future code changes, use `bun run typecheck`, `bun run lint`, and `bun run build` from `apps/trust-quest`, then verify a real Power Apps launch separately.

## Implementation references

- [App startup](../../apps/trust-quest/src/app.tsx)
- [Launch hook](../../apps/trust-quest/src/hooks/use-launch-parameters.ts)
- [Page fallback and onboarding](../../apps/trust-quest/src/pages/index.tsx)
- [Query-propagation plugin](../../apps/trust-quest/plugins/vite-plugin-propagate-query.ts)
