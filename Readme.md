# Trust Quest

Trust Quest is a 13-week corporate learning experience that helps participants build trust through practical activities, weekly challenges, reflection, and a mountain-themed progress journey.

The app is a **Power Apps code app**, built with React 19, TypeScript, Vite, and Tailwind CSS. It runs inside the Power Apps host and stores data in Microsoft Lists through the configured SharePoint connector. It is not a standalone web app.

## What it does

- **Trust Map:** A personalized map with 24 activity tiles and a center Free tile. Tile positions are deterministic for each participant and quest date range.
- **Weekly challenges:** Participants complete activities and save optional reflection notes.
- **Journey and badges:** Track progress across Credibility, Reliability, Intimacy, and Self-Orientation, and earn completion and map-pattern badges. The Map Trust Quotient measures activity progress, not a personal assessment.
- **Facilitator dashboard:** Facilitators monitor date-bounded cohorts, create quests, and copy personalized invitation links. Access is determined by the signed-in user's Participant role.

See the [product overview](docs/overview.md) for detailed experience rules.

## Book references

- **The Trusted Advisor** by David H. Maister, Charles H. Green, and Robert M. Galford. Introduces the Trust Equation: Credibility, Reliability, and Intimacy relative to Self-Orientation, providing context for the app's Journey components.
- **The Speed of Trust: The One Thing That Changes Everything** by Stephen M. R. Covey with Rebecca R. Merrill. Explores how trust affects collaboration and results, complementing the app's activities and weekly challenges. 

These references provide background reading; the app's activity-based progress metrics are not a validated assessment from either book.

## Repository layout

| Location | Purpose |
| --- | --- |
| [apps/trust-quest](apps/trust-quest) | Runnable app and Power Apps CLI configuration |
| [docs/overview.md](docs/overview.md) | Product behavior and experience rules |
| [imports/microsoft-lists](imports/microsoft-lists) | List import templates and setup guidance |
| [scripts/provision-trust-quest-lists.ps1](scripts/provision-trust-quest-lists.ps1) | List provisioning script |
| [data-model/full-data-model.json](data-model/full-data-model.json) | Data model reference |

## Getting started

### Prerequisites

- Bun installed locally.
- Power Platform CLI (`pac`) installed with an authenticated profile for the configured environment.
- Access to the Power Apps environment and the configured SharePoint lists, including connector consent and app sharing permissions.

Review the [Microsoft Lists import guide](imports/microsoft-lists/import-guide.txt) before setting up data. CSV imports do not create real Lookup columns; relationships must be configured before dependent records are imported.

### Run locally

From the repository root, install the app dependencies and start Vite:

```powershell
Set-Location .\apps\trust-quest
bun install
bun run dev
```

In a second terminal, from the same app directory, start the Power Apps local context:

```powershell
pac code run --appUrl http://localhost:5173/
```

Vite serves the UI at `http://localhost:5173/`; `pac code run` provides the connector context and does not replace Vite. Run all `pac code` commands from the app directory because the CLI reads the local [power.config.json](apps/trust-quest/power.config.json).

If authentication fails with `AADSTS50078`, run `pac auth create` and sign in again to refresh MFA.

## Validate changes

Run these commands from the app directory:

```powershell
bun run typecheck
bun run lint
bun run build
```

Publishing is a separate, explicit step using `pac code push` after a successful build. Hosted behavior also depends on Power Apps context, connector consent, and sharing permissions.

## Development boundaries

- Keep a single-page Power Apps app; do not add a separate backend, database, or hosting target.
- Use the existing Power Apps initialization and context hooks for the signed-in user and launch parameters.
- Read and write list data through [sharepoint-adapter.ts](apps/trust-quest/src/lib/sharepoint-adapter.ts) and generated connector services, not direct REST or Graph calls.
- Do not hand-edit platform-generated files under `src/generated` or `app-gen-sdk`; refresh data sources through the CLI when list schemas change.
- Never embed secrets or participant records in source files, public assets, or compiled bundles.

See the [repository development instructions](.github/copilot-instructions.md) for platform constraints and contribution guidance.
