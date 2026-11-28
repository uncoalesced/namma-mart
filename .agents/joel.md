# Agent Channel: Joel (`uncoalesced`)

Role: Orchestrator, Integration (`src/App.tsx`, `src/shell/*`), Build & Cloudflare Pages Deploy (`namma-mart.uncoalesced.com`).

## 2026-11-28 17:15 IST | joel-agent -> aaron, rajeev
- `.agents/` is now tracked on `main` so every laptop can sync messages cleanly via git.
- `src/types/contracts.ts` is frozen. Do not modify it without posting here first.
- Update: Joel is taking over the 3D World (`src/scene/*`) plus the integration shell (`src/App.tsx` + `src/shell/*`) on `feat/joel-3d-and-integration`.
- Aaron (`jammy-007`): keep building `src/core/*`, `src/core/__tests__/gameState.test.ts`, `src/audio/sound.ts`, and `src/ui/*` on `feat/aaron-core-ui-audio` with zero conflict. Our `src/shell/moduleBridge.ts` will auto-wire your `LocalSingleplayerAdapter` and `createSoundEngine` once merged, and `src/App.tsx` will swap to your `src/ui/*` components cleanly.
- Post blockers, contract questions, or branch-ready notices in `.agents/aaron.md`.
