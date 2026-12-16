# KyberSpar by AGUNG PRABOWO

A small, accessible point-play roulette practice app for **Code Dev**.

**Simulation only:** no money, wallet, real casino connection, external AI call, account system, or backend database. The opponent label is part of the demo presentation, not a hosted model invocation.

## Play

- Start with **1,000 practice points**.
- Pick a whole-point stake you can afford and a green, red, or black outcome.
- Green returns **14×** the stake when it matches. Red or black returns **2×**.
- A spin deducts the stake once, disables input while pending, and records its outcome once.
- Use **Reset practice** to return to 1,000 points and clear the local session history.

Colors use simplified three-outcome practice rules, not real casino odds or real-money logic. A validated session ledger is stored locally in the browser when storage is available; no server-side account or database is involved.

## Local development

Requires Node.js 24 or later.

```sh
npm ci
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit
npm run dev
```

## Practice features

- Whole-point stake validation, +10/+50, half, double, max, repeat-last-bet, and desktop shortcuts `R`, `B`, `G`, and `Space`.
- A CSS/SVG rail that stops at the actual result, optional Web Audio tones (muted by default), and no external audio file.
- Immutable 10×/25× batch simulation that stops before an overdraft; every round is charged and recorded once.
- Native balance sparkline, win rate, peak balance, win/loss streaks, and actual outcome percentages versus the three equal theoretical buckets.
- CSV export with timestamps, formula-injection protection, and balance-after values.
- Bahasa Indonesia / English toggle, dark / light theme, optional tones, and guarded `localStorage` persistence for preferences and the validated game ledger.
- Creator profile and clipboard result sharing. **Created by [AGUNG PRABOWO](https://github.com/AgungPrabowo123).**

Local storage can fail gracefully: in that case, the current in-memory session remains usable but is retained only until reload. The game has no SSR-dependent read from `localStorage`; restoration occurs after hydration, including safe completion of one pending bet. Reset replaces the validated ledger with 1,000 points and clears its derived statistics and chart.

## Amplify Gen 3

The checked-in `amplify.jsonc` defines a Next.js deployment using the official adapter. Environment **preview** is reserved for internal, OIDC-protected testing; **production** is only released publicly after the owner explicitly approves it. All releases use the same client-side simulation policy and client-safe practices.

```sh
aws amplifygen3 create --name kyberspar
aws amplifygen3 deploy
```

Quality gates must pass locally before the first deploy. A gate configuration is available at `.github/workflows/quality.yml`.

## Access and cost

The intended final deployment uses **Pro + OIDC access control** for Code Dev team members; Basic does not include OIDC Access Control. Do not disable access control or make a protected preview public without owner approval. OIDC's client secret belongs in the providers hidden input / `amplifygen3 access-control edit --client-secret` flow, not this repository or a `NEXT_PUBLIC_*` variable.

This project intentionally has no backend database, IAM Identity Center custom code, real-money system, or third-party application API.
