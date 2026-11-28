# Namma Mart V2 Roadmap: Playtest Pivot (Post-MVP)

Short, bite-sized upgrade plan from Joel's first live playtest. Build in small slices so nobody gets overwhelmed.

## Core Changes (What Changes from V1)

1. **No More 90s Time Trial -> Unlimited Day & Night Cycle**
   - Endless play across Day 1, Day 2, Day 3+ with Dawn, Morning, Afternoon, Evening, and Night lighting.
   - Player chooses day speed on the Landing Screen:
     - **Normal Mode:** `1 in-game day = 10 real-life minutes` (relaxed, realistic shop rhythm).
     - **Hard Mode:** `1 in-game day = 5 real-life minutes` (faster clock, tighter rush windows).
2. **Realistic, Calmer Pacing (Not Everything At Once)**
   - Spread activity naturally across the day instead of stacking 15s tickets + 20s chaos simultaneously:
     - Morning (`06:00-11:00`): Nandini milk & filter coffee walk-ins, calm restocking.
     - Afternoon (`11:00-17:00`): Steady walk-ins, occasional single delivery order.
     - Evening (`17:00-21:00`): Indiranagar rush hour + quick-commerce peak.
     - Night (`21:00-00:00`): Wind-down, late Maggi orders, streetlamps on, daily ledger summary (without forcing game over).
3. **Upgrade & Delegation Menu for Manu Sloppington (Shopkeeper)**
   - Our protagonist is **Manu Sloppington**, owner of Namma Mart.
   - Spend earned INR in an `Upgrades & Staff` menu so Manu can delegate tasks instead of sprinting everywhere alone:
     - **Stock Boy (Ramesh):** Auto-restocks low shelves from crates.
     - **Cashier (Kavya):** Auto-bills walk-in customers (and hands out INR 2 Eclairs change).
     - **Packing Runner (Suresh):** Auto-packs quick-commerce bags ready at the scooter dock.
     - **Store Gear:** Backup ACT/JioFiber Router (cuts UPI downtime), Tuned Scooter, Larger Filter Coffee Flask.
4. **3D World Fix + Pokemon-Style Fixed Overhead Camera + Flags**
   - Fix the road area rendering properly (grounded continuous asphalt roadbed, curbs, sidewalks, Indiranagar storefronts, clean join from store doorway to street).
   - Switch to a **Pokemon-style 3D fixed overhead camera angle** (elevated 3/4 top-down fixed tilt following Manu smoothly across store and road, no sudden camera flip).
   - Add **Karnataka Rajyotsava flags** (two-band flagpoles and street buntings outside Namma Mart and along 100ft Road, kept within the locked Traditional palette `#ebd6b4` + `#9c451b`/`#561118` unless Joel approves a dedicated flag token in `check-design.mjs`).
5. **Road Traffic (Autos + Bikes) & Roadside Combat System**
   - Populate 100ft Road with both **auto-rickshaws** and **Bangalore two-wheeler bikes**.
   - Hitting an auto or bike **stops Manu on the road** and triggers a **Roadside Showdown** encounter:
     - **Option A - Pay to Escape (`Settlement Maadi`):** Pay INR 100-300 to settle on the spot and ride away immediately.
     - **Option B - Fight / Argue (Turn-Based Combat):** Pokemon-style HP/Patience duel against Angry Auto Anna or Indiranagar Biker using 4 Bangalore moves (e.g., *Kannada Flex*, *Dual Horn Stun*, *Hot Filter Coffee Splash*, *Call Local Corporator* / *Guard*). Win for street respect + zero fine; lose for small INR fine + rating dip.

## Bangalore Lore, Kannada & Inside Jokes Bank

Use these naturally in HUD toasts, customer dialogue, combat moves, and upgrade cards (strictly zero emojis, zero em-dashes, zero banned phrases):
- **Protagonist:** `Manu Sloppington (Shopkeeper)`
- **Kannada / Kanglish lines:**
  - `"Guru, indicator haakbeku!"`
  - `"Macha, meter mele hogalla, one-and-half only!"`
  - `"Swalpa side kodi anna, Silk Board cross aagbeku!"`
  - `"Adjust maadi anna, INR 2 change illa, take Eclairs."`
  - `"Yelli hogthidira guru? 100ft Road one-way idhe!"`
  - `"Filter coffee strong beku, water mix maadbeda."`
  - `"Nandini Blue packet illa andre full Indiranagar riot aaguthe."`
  - `"BBMP road work again, pothole size of Koramangala lake."`
  - `"ACT Fibernet down again, reboot the router macha!"`
  - `"Carry bag INR 5 extra na? Take my helmet only!"`
- **Inside jokes:**
  - Manu Sloppington's legendary shopkeeping hustle.
  - Silk Board Junction time dilation ("left at 7 PM, arrived next Tuesday").
  - Eclairs toffee as official Bangalore INR 2 currency.
  - Indiranagar 12th Main VIP customers ordering 1 Maggi pack via 10-minute delivery from 50m away.

## Clean 3-Person Split (Zero Overlap)

| Owner | Branch | Focus |
|---|---|---|
| **Joel (`uncoalesced`)** | `feat/joel-v2-contracts` -> `main` | Update `src/types/contracts.ts` first (Day/Night, Upgrades, Roadside Combat, Bike/Auto traffic), then integrate `src/App.tsx` |
| **Rajeev (`Finn-78`)** | `feat/rajeev-3d-world` | Fix road rendering, Pokemon overhead fixed camera, Day/Night lighting, Karnataka flags, Bikes + Autos, stop-on-hit trigger |
| **Aaron (`jammy-007`)** | `feat/aaron-core-ui-audio` | Unlimited Day/Night reducer (`10m` Normal / `5m` Hard), calmer pacing, Upgrade/Delegation menu for Manu Sloppington, Roadside Combat UI + reducer, Kannada/Bangalore copy, plus `assets/logo/` drop |
