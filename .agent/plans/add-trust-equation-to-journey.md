# Add Trust Equation to Journey

## Goal

Add a progressive Trust Equation panel to the Journey tab, calculated live from the participant’s assigned bingo card and completed squares.

## Data expectations

- Use the existing `Weight` and `Equation Component` fields on Trust Quest bingo squares.
- Require each square to map to exactly one component: Credibility, Reliability, Intimacy, or Self-Orientation.
- Use positive difficulty weighting consistently for Credibility, Reliability, and Intimacy: Easy = 1, Moderate = 2, Stretch = 3.
- Interpret Self-Orientation weights as reversed source values: Stretch = 1, Moderate = 2, Easy = 3, then convert progress into an improving Low Self-Orientation score for display.
- Treat blank, zero, negative, nonnumeric, or unsupported values as configuration issues and prevent division-by-zero results.
- Keep completion records unchanged; derive scores from their linked bingo squares.

## Calculation

- Calculate each component against the total available weight for that component on the participant’s assigned 24-square card.
- Calculate weighted completion progress independently for Credibility, Reliability, Intimacy, and Low Self-Orientation.
- Convert each component’s progress to a 1–10 score using `1 + 9 × progress^0.7`, capped at 10.
- Present Low Self-Orientation as an improving positive score so every valid completion moves the participant forward.
- Calculate the primary gamified Trust Score as the average of the four positive component scores.
- Show the traditional Trusted Advisor quotient as a secondary value using `(C + R + I) ÷ (11 − Low Self-Orientation)`, with safe denominator handling.

## Journey screen changes

- Add a Trust Equation section to the existing Journey tab without changing the current Mountain Journey or Earned Badges features.
- Show the four 1–10 component scores, weighted completion progress, and the combined Trust Score.
- Explain how Low Self-Orientation is reversed for the traditional quotient.
- Show a concise configuration warning when assigned squares have invalid component or weight data, without blocking the rest of the Journey screen.
- Include accessible labels and clear empty states when a component has no valid available weight.

## Verification

- Confirm scores start at 1 and increase as valid squares are completed.
- Confirm removing a completion recalculates scores correctly.
- Confirm each score uses only the active participant quest and its assigned card.
- Confirm uneven component representation is normalized by available weight.
- Confirm zero or invalid weights never produce `NaN`, infinity, or misleading component scores.
- Confirm the existing Map, Challenges, badges, leaderboard, and facilitator reporting remain unchanged.
