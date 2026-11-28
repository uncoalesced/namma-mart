# Namma Mart: 30-Second Launch Ad & Product Illustration Brief (For Manus AI)

Drop this file directly into Manus AI alongside `public/assets/sprites/` and `public/favicon.svg` to render the 30-second Namma Mart showcase ad.

## Copy-Paste Prompt for Manus AI

```text
Render a crisp, high-energy 30.0-second (1920x1080, 30 fps) animated product illustration and launch ad for "Namma Mart", a 3D browser game built with Three.js, React, and TypeScript where you play as both the owner of an Indiranagar kirana store and its sole scooter delivery driver during the Friday 7 PM rush.

Follow the attached MANUS_30S_AD_VIDEO_BRIEF.md literally:
1. Locked Traditional Palette ONLY (#091433 midnight ground, #394f3d forest, #ebd6b4 parchment, #9c451b terracotta, #561118 oxblood, plus #14203f surface, #363b4d 1px border, #a79c8e muted).
2. Flat geometric vector + crisp low-poly 3D aesthetic. Use 1px solid borders, 4px button/chip radii, 10px card radii, JetBrains Mono for headings/HUD numerals/labels, and IBM Plex Sans for customer dialogue and reviews.
3. Composite the supplied 14 PNG sprites from public/assets/sprites/ and the 9x9 Mosaic mark from public/favicon.svg (center cell empty, never filled).
4. Strictly ZERO AI slop: no CSS/film gradients, no neon glow, no drop-shadows, no glass blur, no pill badges, no generic stock footage, no bounce overshoot, no emojis, and no em-dashes. Transitions are crisp 150ms ease-out cuts and kinetic slides.
```

---

## 1. Visual Identity & Anti-Slop Design System (`uncoalescedDZN` + Traditional Palette)

| Token | Hex | Role in Video |
|---|---|---|
| `midnight` | `#091433` | Full-frame background canvas, evening Bangalore sky, HUD bar, dark ink on parchment |
| `surface` | `#14203f` | Flat card fill, store counter base, 3-lane Bangalore asphalt road |
| `border` | `#363b4d` | Mandatory `1px` solid outlines and hairline dividers (never elevation shadows) |
| `parchment` | `#ebd6b4` | Primary headline/numeral ink, warm kirana floor, Google Maps receipt card, rain streaks |
| `muted` | `#a79c8e` | Eyebrow labels (`12px` tracked uppercase), dashed street lane dividers, secondary labels |
| `forest` | `#394f3d` | Kirana shelving, Indiranagar rain-trees, stocked/delivered indicators, win badge |
| `terracotta` | `#9c451b` | Primary CTA buttons, owner scooter body, active station frame, Filter Coffee Rush boost |
| `oxblood` | `#561118` | Chaos event banner (`UPI SERVER DOWN`, `RAIN SURGE`, `SILK BOARD RUSH`), Silk Board barricades |

### Typography & Geometry Rules
- **Headings, HUD Numerals, Wordmarks & Tags:** `JetBrains Mono` (`public/fonts/JetBrainsMono-VF.ttf`), weight `600`, tracking `-0.01em`, `tabular-nums` for live INR revenue and 90s countdown digits. Eyebrows uppercase at `+0.08em` tracking in `#a79c8e`.
- **Dialogue & Review Body Copy:** `IBM Plex Sans` (`public/fonts/IBMPlexSans-VF.ttf`), weights `400`/`500`/`600`, line-height `1.55`.
- **Brand Mark:** `public/favicon.svg` (9x9 Mosaic grid on `#091433`, center cell `(4,4)` strictly empty).
- **Wordmark:** lowercase `namma mart` and footer `engineered by uncoalesced`.
- **Radii & Borders:** `4px` on buttons, timers, and progress bars; `10px` on cards and the final receipt panel. Always `1px solid #363b4d` (or `#ebd6b4` on highlighted CTA/alert bars). Zero rounded pills, zero blur, zero drop shadows, zero gradients.

---

## 2. Supplied Local Assets to Composite

Stage these files from the repository:
- Mark & Fonts: `public/favicon.svg`, `public/fonts/JetBrainsMono-VF.ttf`, `public/fonts/IBMPlexSans-VF.ttf`
- Role Badges (`512x512` RGBA, Traditional palette):
  - `public/assets/sprites/role_stock.png`
  - `public/assets/sprites/role_billing.png`
  - `public/assets/sprites/role_delivery.png`
  - `public/assets/sprites/role_manager.png`
- Grocery Items (`512x512` RGBA):
  - `public/assets/sprites/item_milk.png` (Nandini Blue Milk, INR 28)
  - `public/assets/sprites/item_maggi.png` (Maggi Masala, INR 15)
  - `public/assets/sprites/item_coffee.png` (Filter Coffee Powder, INR 185)
  - `public/assets/sprites/item_chips.png` (Lay's Magic Masala, INR 20)
  - `public/assets/sprites/item_coconut.png` (Tender Coconut, INR 50)
  - `public/assets/sprites/item_toffee.png` (Eclairs INR 2 change)
- Station Props (`512x512` RGBA, Traditional palette):
  - `public/assets/sprites/prop_crate.png`
  - `public/assets/sprites/prop_upi_stand.png`
  - `public/assets/sprites/prop_bag.png` (with 9x9 Mosaic mark patch)
  - `public/assets/sprites/prop_router.png`

---

## 3. 30-Second Storyboard (1920x1080, 30 fps)

### Beat 01 | 0.0s - 3.5s | Cold Open & Hook
- **Visual:** `#091433` canvas with a 1px `#363b4d` outer frame. The 9x9 `MosaicMark` (`public/favicon.svg`) snaps in cell-by-cell (`150ms` stagger, center cell strictly empty). Eyebrow: `INDIRANAGAR | FRIDAY 19:00 IST`. Headline in `JetBrains Mono`: `One Kirana. One Scooter. 90 Seconds.` Sub-line: `namma mart`.
- **SFX:** Crisp low-mid marimba/synth pulse (`128 BPM`).

### Beat 02 | 3.5s - 8.5s | Inside the 3D Kirana (`[01]` Stock & `[02]` Billing)
- **Visual:** Top HUD locks in (`90s`, `INR 0 / 6,500`, `5.0 / 5.0 STARS`, `STORE`). Isometric 3D cutaway of the kirana (`#ebd6b4` floor, 5 `#394f3d` shelf racks, `#14203f` cutaway walls). Split callout cards on the right with `role_stock.png` (`01 Stock`) and `role_billing.png` (`02 Billing`) + `prop_crate.png`.
- **Action:** Owner refills empty shelf (`+5`), scans milk and Maggi (`item_milk.png`, `item_maggi.png`), and a parchment speech card slides in (`IBM Plex Sans`): `"Anna, INR 2 change illa, take Eclairs"`. `item_toffee.png` + `prop_upi_stand.png` flash green (`#394f3d`) as revenue ticks up to `INR 1,420`.
- **SFX:** `1480 Hz` barcode scan beep, then `660 -> 880 -> 1320 Hz` UPI chime.

### Beat 03 | 8.5s - 13.5s | 15-Second Quick-Commerce Rush (`[03]` Packing)
- **Visual:** Focus shifts to the Packing Table (`role_delivery.png`). Three crisp dark-surface ticket cards (`Zepto`, `Blinkit`, `Instamart`) count down from `15s`. Grocery sprites (`item_coffee.png`, `item_chips.png`, `item_coconut.png`) snap cleanly into `prop_bag.png`, flipping the chip from `#091433` to `#394f3d` `READY FOR SCOOTER`.
- **SFX:** Quick double scan beep + crisp bag-seal thud.

### Beat 04 | 13.5s - 18.5s | 20-Second Bangalore Chaos (`[04]` Manager)
- **Visual:** Full-width `#561118` `oxblood` alert bar drops under the HUD: `UPI SERVER DOWN | REBOOT ROUTER AT MANAGER DESK`. `role_manager.png` + `prop_router.png` appear; progress bar mashes `0% -> 25% -> 50% -> 75% -> 100%` in `1.2s`, clearing the outage. Next banner flashes `RAIN SURGE + SILK BOARD RUSH`. Player hits `Filter Coffee Rush` (`#9c451b` terracotta button + `item_coffee.png`), activating an `8s` boost indicator.
- **SFX:** `140 Hz` router buzz, followed by rising `440 -> 660 -> 990 -> 1320 Hz` Filter Coffee boost triad.

### Beat 05 | 18.5s - 24.5s | 3D 100ft Road to Silk Board Scooter Run
- **Visual:** Dynamic camera sweep out the `#9c451b` storefront doorway onto the 3-lane `#14203f` Bangalore street (`z: 0m -> 175m`). Terracotta scooter weaves around `#394f3d`/`#9c451b` auto-rickshaws and `#561118` barricades under diagonal `#ebd6b4` rain streaks. Crisp distance progress bar (`120m / 175m -> 175m / 175m`). A geometric horn wave pushes an auto out of the lane, hitting the `#394f3d` drop-off beacon at Silk Board Junction (`+INR 990`). Top revenue bar crosses `INR 6,840 / 6,500` in `#394f3d` forest!
- **SFX:** Dual-tone `420/525 Hz` scooter horn honk, then cash-register cha-ching (`980 -> 1960 Hz`).

### Beat 06 | 24.5s - 27.5s | End-of-Shift Google Maps Receipt
- **Visual:** Flat `#ebd6b4` parchment receipt card (`10px` radius, `#091433` ink, `1px` `#363b4d` hairlines) snaps to center:
  - Header badge (`#394f3d` forest): `SHIFT TARGET MET`
  - `Shift Revenue: INR 6,840 / 6,500`
  - `Google Maps Rating: 4.85 / 5.00`
  - `Rank: Indiranagar Legend`
  - Customer Review (`IBM Plex Sans`): `"Ordered Maggi during Silk Board rain, Anna showed up in 10 mins with hot filter coffee." - 5.0 Stars`

### Beat 07 | 27.5s - 30.0s | Closing Lockup
- **Visual:** Hard cut (`150ms`) to `#091433` midnight canvas. Centered `MosaicMark` (`public/favicon.svg`) beside `namma mart` (`JetBrains Mono`), URL pill-free tag `namma-mart.uncoalesced.com`, and bottom hairline footer `3D WEBGL | CLIENT-SIDE | ENGINEERED BY UNCOALESCED`. Hold clean for final 1.5s.
