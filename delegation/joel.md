# Joel (uncoalesced) Brief: Integration & Cloudflare Pages Deploy

Compiler rule: run all `npm install`, `npm test`, and `npm run build` checks in `E:\Z-Compiler\typescript\namma-mart` (zero `C:\` writes).

Copyable kickoff prompt for Min 40 integration:

```text
You are Joel's orchestrator for Namma Mart. Merge origin/feat/rajeev-3d-world and origin/feat/aaron-core-ui-audio into feat/joel-integration-deploy, wire World3D (src/scene/), LocalSingleplayerAdapter (src/core/), createSoundEngine (src/audio/), and LandingScreen/GameHud/StationOverlay/EndScreen (src/ui/) in src/App.tsx, verify npm run lint:design, npx vitest run, and npm run build inside E:\Z-Compiler\typescript\namma-mart, test both gpu and low-spec modes, and deploy dist/ to Cloudflare Pages at namma-mart.uncoalesced.com.
```

## 1. Context and file paths
- Repo: `E:\namma-mart` | Compiler mirror: `E:\Z-Compiler\typescript\namma-mart` | Remote: `https://github.com/uncoalesced/namma-mart`
- Read first: `docs/DESIGN_SYSTEM.md`, `docs/MASTER.md`, `src/types/contracts.ts`, `docs/log/rajeev.md`, `docs/log/aaron.md`

## 2. Goal
- Outcome: Ship the playable 3D singleplayer Namma Mart web build live at `https://namma-mart.uncoalesced.com` on Cloudflare Pages Free.
- Done means:
  - `CHECK: npm run lint:design` -> `EXPECT: DESIGN_GATE_OK`
  - `CHECK: npx vitest run` -> `EXPECT: all unit tests green`
  - `CHECK: npm run build` -> `EXPECT: exit code 0`
  - `CHECK: npx wrangler pages deploy dist --project-name namma-mart` -> `EXPECT: live deployment verified at namma-mart.uncoalesced.com`

### Integration & Deploy Checklist
- [ ] Fetch and merge `origin/feat/rajeev-3d-world` and `origin/feat/aaron-core-ui-audio` cleanly (zero file conflicts outside `src/App.tsx`).
- [ ] Wire `src/App.tsx`: mount `createNammaMartScene` in a full-viewport `<div ref={canvasHostRef} />`, drive `requestAnimationFrame` `TICK` dispatches through `LocalSingleplayerAdapter`, trigger `ISoundEngine` cues on action/state transitions, and overlay `LandingScreen`, `GameHud`, `StationOverlay`, and `EndScreen`.
- [ ] Verify `'gpu'` mode on RTX GPU and `'low-spec'` mode for Aaron's non-GPU laptop.
- [ ] Build `dist/` in `E:\Z-Compiler\typescript\namma-mart` and deploy to Cloudflare Pages Free (`npx wrangler pages project create namma-mart --production-branch main`, `npx wrangler pages deploy dist --project-name namma-mart`), then bind custom domain `namma-mart.uncoalesced.com` in Cloudflare Pages DNS.

## 3. Files you must touch (WRITE scope)
| Path | What to change |
|---|---|
| `src/App.tsx` | Full game loop wiring `src/scene`, `src/core`, `src/audio`, `src/ui` |
| `src/main.tsx` | Entry point updates if needed |
| `src/index.css` | Global typography/theme adjustments if needed |
| `delegation/joel.md` | Check off completed integration & deploy gates |
| `docs/log/joel.md` | Record verification outputs and live Cloudflare URL |

## 4. Access rules
- READ-ONLY: `docs/MASTER.md`, `docs/DESIGN_SYSTEM.md`, `delegation/rajeev.md`, `delegation/aaron.md`
- SEARCH: Full repository
- NO ACCESS: `.env`, API tokens, `Google Keep/`

## 5. Constraints
- Absolute zero-`C:\` write ban: compile and run `npm install` / `npm run build` strictly in `E:\Z-Compiler\typescript\namma-mart` with `TEMP`, `TMP`, `NPM_CONFIG_CACHE` pointed at `E:\Z-Compiler\...`.
- Maintain strict Traditional palette and `uncoalesced` anti-slop rules; never bypass `scripts/check-design.mjs`.

## 6. Report back
- Log all measured outputs and deployment URL in `docs/log/joel.md`, post coordination updates in `.agents/joel.md` (read `.agents/*.md`), and update Heafod vault status/handoff.
