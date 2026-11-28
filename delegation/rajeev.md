# Rajeev (Finn-78) Brief: 3D Kirana & Bangalore Street World

Human setup on your laptop (GPU machine, Hermes + GPT-6 Luna):
1. `git clone https://github.com/uncoalesced/namma-mart.git && cd namma-mart`
2. `git checkout -b feat/rajeev-3d-world`
3. `npm install`

Copy and paste this exact prompt into Hermes (GPT-6 Luna):

```text
You are implementing the 3D world for Namma Mart on branch feat/rajeev-3d-world.
Read delegation/rajeev.md, docs/DESIGN_SYSTEM.md, docs/MASTER.md, and src/types/contracts.ts first.
Build src/scene/World3D.ts, KiranaInterior.ts, BangaloreStreet.ts, Entities3D.ts, InputController.ts, and src/scene/index.ts implementing INammaMartScene3D.
Strict constraints: import all 3D colors from PALETTE_THREE in src/types/contracts.ts (never hardcode off-palette 0x... hex literals), zero external .glb/CDN assets (procedural low-poly Three.js geometry only), support both qualityMode='gpu' and 'low-spec', include `// Engineered by uncoalesced` at the top of every .ts file, never edit files outside your WRITE table, and run `npm run lint:design`, `npx tsc --noEmit`, and `npm run build` until all pass before logging outputs in docs/log/rajeev.md and pushing ONLY feat/rajeev-3d-world.
```

---

## 1. Context and file paths
- Project: Namma Mart (3D singleplayer Indiranagar kirana owner + sole scooter delivery driver simulator)
- Branch: `feat/rajeev-3d-world` (create off `main`; never push directly to `main`)
- Read first, in this order:
  1. `docs/DESIGN_SYSTEM.md`
  2. `docs/MASTER.md`
  3. `src/types/contracts.ts`
- What already exists: Vite + React 18 + Tailwind v4 + Three.js scaffold with locked `PALETTE_THREE` constants, `INammaMartScene3D`, `GameState`, `GameAction`, and automated `npm run lint:design` gate in `scripts/check-design.mjs`.

## 2. Goal
- Outcome: Deliver a smooth, responsive procedural 3D Indiranagar kirana store and Indiranagar-to-Silk-Board scooter delivery street in Three.js implementing `INammaMartScene3D` (`mount`, `update`, `setQualityMode`, `dispose`) with keyboard/interaction controls emitting `GameAction` callbacks.
- Done means (all 3 gates must pass before pushing):
  - `CHECK: npm run lint:design` -> `EXPECT: DESIGN_GATE_OK`
  - `CHECK: npx tsc --noEmit` -> `EXPECT: exit code 0`
  - `CHECK: npm run build` -> `EXPECT: exit code 0 and dist/ built cleanly`

### Deliverables checklist
- [x] `src/scene/KiranaInterior.ts`: Store room (`x` in `[-8, 8]`, `z` in `[-12, 0]`), warm `PALETTE_THREE.parchment` floor, `PALETTE_THREE.forest` shelving units for the 5 items along `z = -9` to `-4` dynamically showing stack meshes matching `state.shelfStock`, backroom crate stack, billing counter at `(-4, -3)` with UPI terminal indicator (flashes `oxblood` when `upiFrozenSec > 0`), packing table at `(4, -3)`, manager desk / router beacon at `(0, -6)`, floor spill mesh when `state.spillActive`, and Filter Coffee aura when `state.coffeeBoostSec > 0`.
- [x] `src/scene/BangaloreStreet.ts`: Storefront threshold & scooter dock at `(0, 0)`, 3-lane street (`x` in `[-4.5, 4.5]`, `z` from `0` to `+180`) using `PALETTE_THREE.surface` asphalt, `PALETTE_THREE.muted` dashed lane dividers, `PALETTE_THREE.forest` Indiranagar roadside trees, `PALETTE_THREE.oxblood` Silk Board barricades/potholes, moving low-poly auto-rickshaws (`terracotta` + `midnight`), rain streak particles when `activeEvent === 'RAIN_SURGE'`, and pulsing `forest` / `terracotta` dropoff beacon ring at `z = order.dropoffDistanceM`.
- [x] `src/scene/Entities3D.ts`: Low-poly owner avatar (in `store` zone), scooter + rider mesh (in `street` zone), walk-in customer queue line at billing counter, and carried crate/order bag visual indicator.
- [x] `src/scene/InputController.ts`: `WASD` / Arrow movement inside store and 3-lane scooter steering + throttle on street, `E` context interact (restock shelf, scan/bill, pack, reboot router, settle carry bag, sweep spill, mount/dismount scooter, complete dropoff), `Space` / `H` scooter horn (`SCOOTER_HORN`), and `F` coffee boost (`TRIGGER_COFFEE_BOOST`). Emit `SYNC_PLAYER_TRANSFORM` throttled cleanly and emit `SCOOTER_COLLISION` when hitting traffic/potholes.
- [x] `src/scene/World3D.ts` & `src/scene/index.ts`: Export `createNammaMartScene(callbacks: SceneCallbacks): INammaMartScene3D`. Smooth isometric-follow camera inside store (`z <= 0`) lerping cleanly to third-person chase camera on street (`z > 0`). Implement `setQualityMode('gpu' | 'low-spec')`: `'gpu'` enables shadows, antialias, and full rain/coffee particles; `'low-spec'` forces `pixelRatio = 1`, `MeshLambertMaterial`, `shadows = false`, and minimal particle count so Aaron's non-GPU laptop runs smoothly.

## 3. Files you must touch (WRITE scope)
| Path | What to change |
|---|---|
| `src/scene/World3D.ts` | Main `INammaMartScene3D` renderer, lighting, camera lerp, loop |
| `src/scene/KiranaInterior.ts` | Store walls, 5 dynamic shelves, stations, spill & router beacons |
| `src/scene/BangaloreStreet.ts` | 3-lane Indiranagar street, autos, potholes, rain, dropoff ring |
| `src/scene/Entities3D.ts` | Owner, scooter, walk-in customer queue, carried item meshes |
| `src/scene/InputController.ts` | Keyboard movement, steering, proximity station detection & actions |
| `src/scene/index.ts` | Public barrel export (`createNammaMartScene`, `World3D`) |
| `delegation/rajeev.md` | Check off completed items above |
| `docs/log/rajeev.md` | Paste measured command outputs and notes |

Nothing outside this table may be written. Never edit `src/types/contracts.ts` or `src/App.tsx`.

## 4. Access rules
- READ-ONLY (open, never edit): `src/types/contracts.ts`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `package.json`, `tsconfig.json`, `vite.config.ts`, `scripts/check-design.mjs`, `docs/MASTER.md`, `docs/DESIGN_SYSTEM.md`, `delegation/aaron.md`, `delegation/joel.md`
- SEARCH scope: `src/`, `docs/`, `delegation/`
- NO ACCESS: `.env`, keys, anything outside the repo

## 5. Constraints
- Use ONLY `PALETTE_THREE` from `../types/contracts` for all Three.js materials and lights. `npm run lint:design` rejects any off-palette `0x...` or `#hex` literal.
- Zero external `.glb`, texture, audio, or CDN URLs. Everything must be 100% procedural Three.js geometry.
- Put `// Engineered by uncoalesced` at the top of every `.ts` file you create.
- Zero emojis, zero em-dashes/en-dashes, zero occurrences of the banned alternate store name.
- Git: commit and push ONLY to `feat/rajeev-3d-world` (`git push -u origin feat/rajeev-3d-world`). Never push to `main`.

## 6. Report back
- Before building: if any type in `src/types/contracts.ts` blocks you, stop and flag it in `docs/log/rajeev.md` immediately.
- Log measured outputs of `npm run lint:design`, `npx tsc --noEmit`, and `npm run build` in `docs/log/rajeev.md`, check boxes above, post status in `.agents/rajeev.md` (read `.agents/*.md` first), commit, and push `feat/rajeev-3d-world`.

---

## 7. Phase 2 (V2 Playtest Pivot - Bite-Sized Tasks)

Read `delegation/V2_ROADMAP.md` first. Pull `origin/main` after Joel lands the V2 `src/types/contracts.ts` update, then tackle these 5 focused items one by one:

Copyable V2 prompt for Hermes (GPT-6 Luna):
```text
Read delegation/V2_ROADMAP.md, delegation/rajeev.md (Section 7), and src/types/contracts.ts first.
Update src/scene/* on feat/rajeev-3d-world for Namma Mart V2:
1) Fix BangaloreStreet.ts road rendering (solid grounded asphalt, curbs, sidewalks, roadside Indiranagar shopfronts, clean store-to-road seam).
2) Switch World3D.ts to a Pokemon-style 3D fixed overhead 3/4 camera angle following Manu Sloppington smoothly across both store and street (no jarring angle flip).
3) Add Day/Night lighting & sky transitions synced to state.timeOfDay (streetlamps + warm kirana lights at evening/night).
4) Add Karnataka Rajyotsava flags/buntings outside Namma Mart and along 100ft Road (using PALETTE_THREE tokens only so npm run lint:design passes).
5) Add Bangalore two-wheeler bikes alongside auto-rickshaws on the road; when Manu hits a bike or auto, halt the scooter and emit the roadside encounter collision with vehicle type ('auto' | 'bike').
Run npm run lint:design, npx vitest run, and npm run build before pushing feat/rajeev-3d-world.
```

### V2 Checklist (Do One Item At A Time)
- [ ] **Fix Road Rendering (`BangaloreStreet.ts`):** Continuous grounded asphalt plane (`y = 0`), raised curbs, sidewalks, Indiranagar shopfronts/trees lining both sides, zero floating geometry or z-fighting.
- [ ] **Pokemon-Style Overhead Fixed Camera (`World3D.ts`):** Elevated fixed-angle 3/4 overhead camera smoothly tracking Manu Sloppington in both store and street zones (consistent angle, clean readability).
- [ ] **Day & Night Lighting (`World3D.ts` + `KiranaInterior.ts` + `BangaloreStreet.ts`):** Smooth light/sky shift from Dawn -> Day -> Evening -> Night driven by `state.timeOfDay`, with warm kirana bulbs and streetlamps switching on at dusk.
- [ ] **Karnataka Flags (`KiranaInterior.ts` + `BangaloreStreet.ts`):** Add Karnataka flag poles outside the storefront and festive street buntings along 100ft Road using `PALETTE_THREE`.
- [ ] **Bikes + Autos & Stop-on-Hit (`BangaloreStreet.ts` + `InputController.ts`):** Add low-poly two-wheeler bikes alongside autos; colliding stops scooter movement immediately and dispatches the encounter trigger (`'auto'` or `'bike'`) so Aaron's Roadside Combat modal opens.
