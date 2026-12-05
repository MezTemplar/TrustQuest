# Trust Equation in Journey

## Status

Source reviewed on 2026-12-05 at `d62d433`. Journey displays a weighted **Map Trust Quotient**, not the originally proposed average Trust Score. Source inspection only; hosted calculation/interaction checks remain pending.

## Implemented data mapping

- The adapter reads configured `Weight` and `EquationComponent` from the SharePoint Map definitions.
- Normalize component spelling, spaces, and hyphens. Self-Orientation and Low Self-Orientation map to the internal `Low Self-Orientation` component.
- Missing or unsupported components fall back to category: Reliability/Accountability -> Reliability; Intimacy/Empathy/Collaboration -> Intimacy; SelfOrientation -> Low Self-Orientation; otherwise Credibility.
- A configured numeric weight greater than zero is used unchanged. Other weights fall back to **Easy = 3, Moderate = 2, otherwise = 1** for every component. The original Easy = 1 / Stretch = 3 proposal is not the implemented fallback.
- Completion records are unchanged; only the active quest's completions on the assigned 24-square card contribute. The free tile is excluded.

## Implemented calculation and display

- For each component, `p` is completed positive weight divided by available positive weight, capped at 1. With no available weight, `p = 0`.
- Credibility, Reliability, and Intimacy use `1 + 9 * p^0.7`, increasing from 1 to 10.
- Displayed Self-Orientation uses `10 - 9 * p^0.7`, decreasing from 10 to 1 as Low Self-Orientation activities are completed.
- Map Trust Quotient is `(Credibility + Reliability + Intimacy) / Self-Orientation`, from 0.3 to 30 for finite valid weights. There is no separate average Trust Score.
- Arrange the three numerator boxes with plus signs above a fraction bar, and Self-Orientation below. Show one-decimal scores, weighted completion bars, earned/available weight, and accessible labels.
- Explain that the quotient measures Map activity rather than personal trustworthiness. Mountain Journey and Earned Badges remain separate sections.

## Remaining configuration checks

- Invalid weights/components are mapped to fallbacks rather than reported as configuration warnings. No distinct missing-component empty state is rendered; zero available weight shows the baseline score and `0 of 0` points.
- `configuredWeight > 0` is not a finite-number check. Do not claim all non-finite input is guarded; verify source validation and decide whether explicit adapter validation/warnings are required.
- Preserve the current quotient model unless a product change is requested; do not reintroduce the superseded average-score design.

## Verification still required

- Confirm finite valid data starts at C/R/I = 1, Self-Orientation = 10, quotient = 0.3; complete all represented components and confirm 10/10/10/1 and quotient = 30.
- Check uneven weight distribution, uncompletion, zero available weight, fallback mappings, and active-quest/card isolation.
- Exercise invalid and non-finite weight inputs before claiming robust configuration handling.
- Confirm Map, Challenges, journey progress, badges, leaderboard, and facilitator reporting are unaffected by equation recalculation.

## Implementation references

- [Journey calculations and panel](../../apps/trust-quest/src/pages/index.tsx)
- [Definition mapping](../../apps/trust-quest/src/lib/sharepoint-adapter.ts)
- [Product equation rules](../../docs/overview.md)
