# Aaron (jammy-007) Brief: Game Core, Audio & UI

Human setup on your laptop (Non-GPU machine, Antigravity Carbon & Neon):
1. `git clone https://github.com/uncoalesced/namma-mart.git && cd namma-mart`
2. `git checkout -b feat/aaron-core-ui-audio`
3. `npm install`

Copy and paste this exact prompt into Antigravity (Carbon or Neon):

```text
You are implementing the deterministic game core, unit tests, Web Audio synthesizer, and Tailwind UI for Namma Mart on branch feat/aaron-core-ui-audio.
Read delegation/aaron.md, docs/DESIGN_SYSTEM.md, docs/MASTER.md, and src/types/contracts.ts first.
Build src/core/*, src/core/__tests__/gameState.test.ts, src/audio/sound.ts, and src/ui/*.tsx.
Strict constraints: you have NO discrete GPU, so verify 100% via Vitest tests (written first or alongside src/core/) and low-spec CPU checks; follow docs/DESIGN_SYSTEM.md literally (locked 8 Traditional palette classes only: midnight, forest, parchment, terracotta, oxblood, surface, border, muted; radii strictly rounded-[4px] or rounded-[10px]; 1px borders and hairlines; lucide-react icons; MosaicMark; zero emojis, zero gradients, zero shadows, zero backdrop-blur, zero rounded-full pills); include `// Engineered by uncoalesced` at the top of every .ts/.tsx file; never touch src/types/contracts.ts, src/App.tsx, or src/scene/; run `npm run lint:design`, `npx vitest run`, `npx tsc --noEmit`, and `npm run build` and paste verbatim passing outputs into docs/log/aaron.md before pushing ONLY feat/aaron-core-ui-audio.
```

---

## 1. Context and file paths
- Project: Namma Mart (3D singleplayer Indiranagar kirana owner + sole scooter delivery driver simulator)
- Branch: `feat/aaron-core-ui-audio` (create off `main`; never push directly to `main`)
- Read first, in this order:
  1. `docs/DESIGN_SYSTEM.md`
  2. `docs/MASTER.md`
  3. `src/types/contracts.ts`
- What already exists: Vite + React 18 + Tailwind v4 + Vitest scaffold, self-hosted `JetBrains Mono` & `IBM Plex Sans` fonts, `<MosaicMark />`, frozen `GameState` / `GameAction` / `TransportAdapter` / `ISoundEngine` types in `src/types/contracts.ts`, and `scripts/check-design.mjs` gate.

## 2. Goal
- Outcome: Deliver a pure, deterministic, thoroughly unit-tested `GameState` reducer + `LocalSingleplayerAdapter`, zero-MP3 Web Audio API sound synthesizer, witty Bangalore customer dialogue, and flat high-contrast UI overlays (`LandingScreen`, `GameHud`, `StationOverlay`, `EndScreen`).
- Done means (all 4 gates must pass with verbatim outputs pasted in `docs/log/aaron.md`):
  - `CHECK: npm run lint:design` -> `EXPECT: DESIGN_GATE_OK`
  - `CHECK: npx vitest run` -> `EXPECT: all unit tests passing, 0 failed, 0 skipped`
  - `CHECK: npx tsc --noEmit` -> `EXPECT: exit code 0`
  - `CHECK: npm run build` -> `EXPECT: exit code 0 and dist/ built cleanly`

### Deliverables checklist (Definition of Done: write Vitest tests alongside core logic, never after)
- [x] `src/core/items.ts` & `src/core/events.ts`: Item helpers (`ITEM_LIST`, shelf stock helpers, price totals) and 20s chaos event scheduler (`UPI_DOWN` 8s QR freeze + router reboot, `RAIN_SURGE` Maggi & Filter Coffee delivery surge, `SILK_BOARD_RUSH` 2x patience drain + INR 5 carry-bag dispute).
- [x] `src/core/gameState.ts` & `src/core/transport.ts` & `src/core/index.ts`: Pure `createInitialState(qualityMode)` and `gameReducer(state, action)` handling all 19 `GameAction` variants (`START_SHIFT`, `RESET_SHIFT`, `TICK`, `SYNC_PLAYER_TRANSFORM`, `PICKUP_CRATE`, `RESTOCK_SHELF`, `SCAN_WALKIN_ITEM`, `COMPLETE_WALKIN_PAYMENT`, `GIVE_TOFFEE_CHANGE`, `PACK_ORDER_ITEM`, `MOUNT_SCOOTER`, `COMPLETE_STREET_DELIVERY`, `RETURN_TO_STORE`, `MASH_REBOOT_ROUTER`, `SETTLE_CARRY_BAG`, `SWEEP_SPILL`, `TRIGGER_COFFEE_BOOST`, `SCOOTER_HORN`, `SCOOTER_COLLISION`). Export `LocalSingleplayerAdapter` implementing `TransportAdapter`.
- [x] `src/core/__tests__/gameState.test.ts`: Comprehensive pure tests covering: initial state (`90s`, `5.0` rating, `5` full shelves), walk-in scan + Eclairs INR 2 change + checkout revenue, UPI freeze blocking payment until `MASH_REBOOT_ROUTER` clears it, 15s delivery packing -> `MOUNT_SCOOTER` -> `COMPLETE_STREET_DELIVERY` payout, expired order rating penalty, chaos event trigger at 20s marks, `SILK_BOARD_RUSH` 2x patience drain, and shift win/loss boundary (`>= 6500` INR and `>= 3.5` stars).
- [x] `src/audio/sound.ts`: Export `createSoundEngine(): ISoundEngine` synthesizing `scan_beep`, `upi_chime`, `scooter_horn`, `cash_register`, `router_buzz`, `order_expired`, and `coffee_boost` cleanly via `AudioContext` oscillators/gain envelopes (zero external MP3s, safe no-op if `AudioContext` is unavailable in headless/test mode).
- [x] `src/ui/bangaloreCopy.ts`: Authentic Bangalore customer & delivery lines (`"Anna, INR 2 change illa, take Eclairs"`, `"Fast maadi, Silk Board traffic!"`, `"Carry bag INR 5 extra na?!"`, `"Filter coffee kudidhu speed up maadi!"`) and End-of-Shift Google Maps review generator tied to final rating and revenue.
- [x] `src/ui/LandingScreen.tsx`, `GameHud.tsx`, `StationOverlay.tsx`, `EndScreen.tsx`, `src/ui/index.ts`: Flat, anti-slop Tailwind components strictly obeying `docs/DESIGN_SYSTEM.md`:
  - `LandingScreen`: `<MosaicMark />`, `namma mart` mono wordmark, `01..04` indexed role/control cards, `'gpu'` vs `'low-spec'` toggle (default `'low-spec'` when `hardwareConcurrency` or WebGL check suggests integrated/no GPU, or user toggle), `Start 90s Shift` button (`bg-terracotta text-parchment rounded-[4px]`).
  - `GameHud`: Top bar (`bg-midnight/95` or solid `bg-midnight border-b border-border`) showing tabular-nums Timer (`90s`), Revenue (`INR X / 6,500` bar), Google Maps Rating (`X.X / 5.0`), Active Zone badge (`STORE` / `STREET`), `Filter Coffee Rush` button, mute toggle, and high-contrast `bg-oxblood` Chaos Event banner when `activeEvent !== 'NONE'`.
  - `StationOverlay`: Contextual compact tactile panel when `player.nearbyStation !== null` (or quick hotkey tabs `1..4`) so players can click or press keys to restock, scan/give Eclairs, pack 15s Zepto/Blinkit/Instamart tickets, or mash `[REBOOT ROUTER]` / `[SETTLE INR 5 BAG]` / `[SWEEP SPILL]`.
  - `EndScreen`: Parchment Google Maps receipt card (`bg-parchment text-midnight border-border rounded-[10px]`) with tabular breakdown (Revenue, Stars, Deliveries, Walk-ins, Toffee Changes, Shift Result `SHIFT TARGET MET` or `TARGET MISSED`), funny Bangalore customer reviews, and `Play Again` button.

## 3. Files you must touch (WRITE scope)
| Path | What to change |
|---|---|
| `src/core/items.ts` | Catalog helpers and initial shelf stock factory |
| `src/core/events.ts` | 20s chaos event trigger and resolution logic |
| `src/core/gameState.ts` | Deterministic `gameReducer` and `createInitialState` |
| `src/core/transport.ts` | `LocalSingleplayerAdapter` implementing `TransportAdapter` |
| `src/core/index.ts` | Core barrel exports |
| `src/core/__tests__/gameState.test.ts` | Vitest suite (write first or alongside core) |
| `src/audio/sound.ts` | Web Audio API synthesizer (`createSoundEngine`) |
| `src/ui/bangaloreCopy.ts` | Dialogue bubbles & Google Maps review templates |
| `src/ui/LandingScreen.tsx` | Title, controls, GPU/Low-Spec selector, Start CTA |
| `src/ui/GameHud.tsx` | Top HUD bar, chaos banner, boost & mute controls |
| `src/ui/StationOverlay.tsx` | Contextual store station & street delivery ticket cards |
| `src/ui/EndScreen.tsx` | Google Maps receipt & shift verdict screen |
| `src/ui/index.ts` | UI barrel exports |
| `delegation/aaron.md` | Check off completed items above |
| `docs/log/aaron.md` | Paste exact test, lint, and build outputs |

Nothing outside this table may be written. Never edit `src/types/contracts.ts`, `src/App.tsx`, or `src/scene/`.

## 4. Access rules
- READ-ONLY (open, never edit): `src/types/contracts.ts`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `package.json`, `tsconfig.json`, `vite.config.ts`, `scripts/check-design.mjs`, `docs/MASTER.md`, `docs/DESIGN_SYSTEM.md`, `delegation/rajeev.md`, `delegation/joel.md`
- SEARCH scope: `src/`, `docs/`, `delegation/`
- NO ACCESS: `.env`, keys, `src/scene/`

## 5. Constraints
- No GPU required: do NOT import `three` anywhere in `src/core/`, `src/audio/`, or `src/ui/`. Test everything with `npx vitest run` and `npm run build` (`low-spec` ready).
- Strict `uncoalescedDZN` styling: ONLY `midnight`, `forest`, `parchment`, `terracotta`, `oxblood`, `surface`, `border`, `muted` classes; ONLY `rounded-[4px]` and `rounded-[10px]`; NO gradients, blur, shadows, `rounded-full`, default Tailwind color classes, emojis, or em/en-dashes (`npm run lint:design` enforces all of these).
- Put `// Engineered by uncoalesced` at the top of every `.ts` and `.tsx` file.
- Git: commit and push ONLY to `feat/aaron-core-ui-audio` (`git push -u origin feat/aaron-core-ui-audio`). Never push to `main`.

## 6. Report back
- Paste the exact verbatim terminal output of `npm run lint:design`, `npx vitest run`, `npx tsc --noEmit`, and `npm run build` into `docs/log/aaron.md` before checking off tasks in `delegation/aaron.md`, post your ready ping in `.agents/aaron.md` (read `.agents/*.md` for messages from Joel), commit, and push `feat/aaron-core-ui-audio`.

---

## 7. Phase 2 (V2 Playtest Pivot - Bite-Sized Tasks)

Read `delegation/V2_ROADMAP.md` first. Pull `origin/main` (note: `assets/logo/` is live now for your new logo and asset drops!). Tackle these 5 focused slices one at a time so it stays clean and manageable:

Copyable V2 prompt for Antigravity (Carbon or Neon):
```text
Read delegation/V2_ROADMAP.md, delegation/aaron.md (Section 7), assets/logo/README.md, and src/types/contracts.ts first.
Update src/core/*, src/ui/*, src/audio/*, and assets/logo/ on feat/aaron-core-ui-audio for Namma Mart V2:
1) Add the new Namma Mart logo into assets/logo/ (Traditional palette only, zero gradients/banned copy).
2) Replace the 90s time-trial with unlimited Day & Night play: LandingScreen lets player pick Normal (10 min = 1 day) or Hard (5 min = 1 day), and GameHud displays Day #, clock/time-of-day badge, and calmer realistic waves instead of simultaneous chaos pileups.
3) Build the Upgrades & Delegation Menu so Manu Sloppington (Shopkeeper) can spend INR to hire helpers (Stock Boy Ramesh, Cashier Kavya, Packing Runner Suresh) and buy store/scooter upgrades.
4) Build the Roadside Combat System: colliding with an auto or bike stops the scooter and opens a Pokemon-style Bangalore Showdown modal where Manu can either Pay to Escape ("Settlement Maadi") or Fight turn-by-turn with 4 Bangalore/Kannada moves.
5) Expand src/ui/bangaloreCopy.ts with Manu Sloppington lore, Kannada/Kanglish lines, and Bangalore inside jokes (zero emojis, zero em-dashes, zero banned phrases).
Write Vitest unit tests for Day/Night clock, helper auto-delegation, and combat resolution; verify npm run lint:design, npx vitest run, and npm run build before pushing feat/aaron-core-ui-audio.
```

### V2 Checklist (Do One Slice At A Time)
- [ ] **Logo & New Assets (`assets/logo/`):** Drop the new Namma Mart logo into `assets/logo/` (follow `assets/logo/README.md`) and wire into `LandingScreen.tsx` / `GameHud.tsx`.
- [ ] **Unlimited Day/Night + Realistic Pacing (`src/core/gameState.ts`, `src/core/events.ts`, `src/ui/LandingScreen.tsx`, `src/ui/GameHud.tsx`):** Remove the 90s hard cutoff; add `Normal (10m/day)` and `Hard (5m/day)` toggle on `LandingScreen`; pace walk-ins, deliveries, and events realistically by time-of-day (Morning / Afternoon / Evening / Night) with breathing room.
- [ ] **Manu Sloppington Upgrade & Delegation Menu (`src/core/upgrades.ts`, `src/ui/UpgradeMenu.tsx`):** Spend INR to hire Ramesh (auto-restock), Kavya (auto-bill + Eclairs change), Suresh (auto-pack), plus Backup Router, Tuned Scooter, and Filter Coffee Flask upgrades.
- [ ] **Roadside Combat System (`src/core/combat.ts`, `src/ui/RoadsideCombatModal.tsx`):** Triggered on auto/bike hit; offers `Pay to Escape` (instant INR settlement) OR turn-based Pokemon-style fight (HP/Patience bars + 4 Bangalore moves like *Kannada Flex*, *Horn Stun*, *Filter Coffee Splash*, *Call Corporator*).
- [ ] **Kannada, Bangalore References & Inside Jokes (`src/ui/bangaloreCopy.ts`) + Vitest Tests:** Add authentic Kannada/Kanglish lines, Manu Sloppington references, and unit tests covering Day/Night progression, helper delegation, and combat win/lose/pay outcomes.
