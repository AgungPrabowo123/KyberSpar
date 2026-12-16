# KyberSpar

A small, accessible point-play roulette practice app for **Code Dev**.

**Simulation only:** no money, wallet, real casino connection, external AI call, account system, or backend database. The opponent label is part of the demo presentation, not a hosted model invocation.

## Play

- Start with **1,000 practice points**.
- Pick a whole-point stake you can afford and a green, red, or black outcome.
- Green returns **14×** the stake when it matches. Red or black returns **2×**.
- A spin deducts the stake once, disables input while pending, and records its outcome once.
- Use **Reset practice** to return to 1,000 points and clear the local session history.

Colors use simplified three-outcome practice rules, not real casino odds or real-money logic. The history lives in React memory only and disappears on reload.

## Local development

Requires Node.js 24 or later.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run dev
```

## Amplify Gen 3

The checked-in `amplify.jsonc` defines a Next.js deployment using the official adapter. The app uses environment **preview**, with `main` for production only after separate human approval.

```sh
aws amplifygen3 create --name kyberspar
aws amplifygen3 deploy
```

Quality gates must pass locally before the first deploy. A gate configuration is available at `.github/workflows/quality.yml`.

## Access and cost

The intended final deployment uses **Pro + OIDC access control** for Code Dev team members; Basic does not include OIDC Access Control. Do not disable access control or make a protected preview public without owner approval. OIDC's client secret belongs in the providers hidden input / `amplifygen3 access-control edit --client-secret` flow, not this repository or a `NEXT_PUBLIC_*` variable.

This project intentionally has no backend database, IAM Identity Center custom code, real-money system, or third-party application API.
