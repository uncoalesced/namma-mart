# Namma Mart

Client-side 3D browser game built with TypeScript, Vite, Three.js, React 18, and Tailwind CSS, targeting Cloudflare Pages at `namma-mart.uncoalesced.com`.

You play as both the supermarket owner of an Indiranagar kirana store and its sole scooter delivery driver during the Friday 7 PM rush. Survive 90 seconds, resolve chaos events every 20 seconds, and hit INR 6,500 revenue while keeping your Google Maps rating at or above 3.5 stars.

## Quickstart

```bash
npm install
npm run lint:design
npm test
npm run build
```

## Team & Delegation

Start from [`delegation/README.md`](delegation/README.md):

- **Joel (`uncoalesced`)**: [`delegation/joel.md`](delegation/joel.md) (Integration & Cloudflare Pages Deploy, branch `feat/joel-integration-deploy`)
- **Rajeev (`Finn-78`)**: [`delegation/rajeev.md`](delegation/rajeev.md) (3D Kirana + Bangalore Street in Three.js, branch `feat/rajeev-3d-world`)
- **Aaron (`jammy-007`)**: [`delegation/aaron.md`](delegation/aaron.md) (Deterministic Game Core, Vitest Suite, Web Audio & Tailwind HUD, branch `feat/aaron-core-ui-audio`)

## Architecture & Design Rules

- [`docs/MASTER.md`](docs/MASTER.md): Game loop, 60-minute sprint plan, spatial coordinate contract, `QualityMode` (`gpu` vs `low-spec`), and strict zero-overlap file ownership.
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md): Locked 5-color Traditional palette (`#091433`, `#394f3d`, `#ebd6b4`, `#9c451b`, `#561118`) and `uncoalesced` anti-slop UI rules enforced by `scripts/check-design.mjs`.
- [`src/types/contracts.ts`](src/types/contracts.ts): Frozen shared TypeScript interfaces imported by all branches.
