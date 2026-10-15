# Trust Quest — Power Apps code app

Trust Quest is a Power Apps code app (Power Apps Vibe), not a standalone web app. It is a React 19 + TypeScript + Vite SPA hosted by Power Apps and published with the Power Platform CLI (`pac`). Product behavior is documented in [docs/overview.md](../docs/overview.md). Follow that document for experience rules; follow this file for platform constraints.

The runnable app is [apps/trust-quest](../apps/trust-quest). Work from that folder. Do not add a second frontend, backend, database, or hosting target. There is no root `power.config.json`; `pac code` only reads the config in the current directory.

## Platform boundaries

- Call `initialize()` from `@microsoft/power-apps/app` once on startup. It already runs in [apps/trust-quest/src/app.tsx](../apps/trust-quest/src/app.tsx). Do not replace it with a custom auth provider.
- Read the signed-in user and launch values from `getContext()`, through [use-user.ts](../apps/trust-quest/src/hooks/use-user.ts) and [use-launch-parameters.ts](../apps/trust-quest/src/hooks/use-launch-parameters.ts). The app runs in a Power Apps iframe. React Router search params are a local-dev fallback only; hosted `email`, `startDate`, and `endDate` arrive as `context.app.queryParams`.
- Persist data only through the configured SharePoint connector and generated services. Do not call SharePoint REST, Microsoft Graph, Dataverse Web API, or `fetch` against connector endpoints.
- Do not add a server, API routes, service worker, or direct connector credentials. The Power Apps host authenticates the user and enforces connector consent, DLP, and sharing.
- Compiled assets are publicly hosted. Do not embed secrets, participant records, or other organizational data in source, `public/`, or the bundle. Load that data after authentication.
- Excel Online connectors are unsupported. Do not add Power BI integration, SharePoint form integration, Power Apps for Windows assumptions, or Power Platform Git integration.
- Keep the app a single-page application. `vite.config.ts` uses `base: './'` and `inlineDynamicImports: true` so Power Apps can host one bundle. Do not add code splitting, absolute asset URLs, or a multi-page build.
- Keep [plugins/vite-plugin-propagate-query.ts](../apps/trust-quest/plugins/vite-plugin-propagate-query.ts). It forwards the host query string to the script, stylesheet, images, and fetch calls. Do not remove or bypass it.
- [apps/trust-quest/power.config.json](../apps/trust-quest/power.config.json) is the CLI config for this app. It must stay beside `src/generated/`, `app-gen-sdk/`, and `.power/`. Do not add a second config at the repo root.
- `pac code run` requires `environmentId` in that file. The current value is the ShaunMosher environment (`9ae1d2b9-2eff-e779-9864-17db184b661c`), which matches the SharePoint connector runtime. `region` is `prod`. `localAppUrl` is `http://localhost:5173/`. Do not invent another environment ID or hand-edit connection IDs.
- Change connections with `pac code add-data-source` and `pac code delete-data-source` from `apps/trust-quest`. Do not commit or invent connection secrets.

## Data access

All eight entities use the SharePoint connection in `power.config.json`: Participants, Bingo Squares, Weekly Challenges, Badges, Participant Quests, Bingo Completions, Challenge Completions, and Badge Awards.

- Generated files under `src/generated/` and `app-gen-sdk/` are platform-owned. Do not hand-edit models, services, hooks, validators, or the SDK. After a list schema change, refresh the data source and then update the adapter.
- App code consumes the mapped hooks in [sharepoint-adapter.ts](../apps/trust-quest/src/lib/sharepoint-adapter.ts). Add new reads and writes there rather than calling generated services from pages.
- SharePoint record IDs are numeric. Choice fields are key arrays such as `statusKey` and `currentLevelKeys`. The primary text column is `name1`, not `name` or `title`.
- Lookup writes must include the parent `{ id, name1 }`. Map domain names in the adapter; do not leak generated field names into UI components.
- OData filters support only `and`, `or`, `eq`, `ne`, `gt`, `ge`, `lt`, `le`, and `startswith`. Lists are server-pageable with `top` and `skiptoken`. Do not assume `contains`, joins, or full client-side scans of large lists.
- Never render or accept an input for a system `id`. Use generated Zod create/update schemas for forms.
- Creating a list from CSV does not create real Lookup columns. Follow [imports/microsoft-lists/import-guide.txt](../imports/microsoft-lists/import-guide.txt) before changing import or provisioning steps.

## Product rules that code must preserve

- Participants and facilitators are distinguished by the signed-in user's Participant `roleKey`. Hide the Facilitator tab from participant-role users.
- A quest is date-bounded and named `Trust Quest — YYYY-MM-DD`. The first progress save may create a missing participant and quest. Scope facilitator metrics to the selected quest dates.
- Map content is deterministic: seed from lowercase email, start date, and end date; sort source records; shuffle; select 24 tiles. Positions must stay stable across refreshes. Fewer than 24 valid squares leaves disabled blanks.
- Map completions advance their configured Trust Equation component by positive weight. Badge rules are Map Count, Challenge Count, Map Pattern, and Overall Progress.
- Keep the Appalachian trail visual language already used by the UI. Use existing shadcn/Radix components in `src/components/ui` instead of adding another component library.

## Change rules

- Prefer editing [pages/index.tsx](../apps/trust-quest/src/pages/index.tsx), adapter code, and small extracted components. Do not restructure routing or introduce a new state library. React Query and the existing Jotai provider are already wired.
- Do not add dependencies unless the current stack cannot meet the requirement. Allowed UI/data stack is React, TypeScript, Vite, Tailwind 4, Radix, TanStack Query, Zod, and `@microsoft/power-apps`.
- Match existing style: functional components, `@/` imports, named exported hooks, and no speculative abstractions.
- Do not add tests, docs, or README changes unless requested. The app README is still the Vite template and is not the source of product behavior.

## Local run

Run both commands from [apps/trust-quest](../apps/trust-quest). `pac code` does not walk up to find `power.config.json`.

1. `bun run dev` serves the Vite app at `http://localhost:5173/`.
2. `pac code run --appUrl http://localhost:5173/` loads connector context for that app. Optional `--port` selects the config server port. This command does not replace Vite.

`pac code run` authenticates with the active `pac` profile. If it fails with `AADSTS50078`, the profile's MFA has expired; the user must run `pac auth create` and sign in again. Do not bypass that prompt or store tokens in the repo.

`pac` 2.12 may print a tip to use the npm CLI (`pa`, `@microsoft/power-apps-cli`). This repo's documented workflow remains `pac` because that is the installed CLI. If `pa` is used later, the equivalent local command is `pa app run` from the same folder. `pa app run --config-only` is only for the case where Vite is already running.

## Validation

From `apps/trust-quest`, with its package manager:

- `bun run typecheck` for TypeScript.
- `bun run lint` for oxlint.
- `bun run build` before any change intended for `pac code push`.

Do not run `pac code push` unless the user explicitly asks to publish. Hosted behavior still depends on Power Apps context and connector consent.
