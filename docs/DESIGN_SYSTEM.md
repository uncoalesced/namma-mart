# Namma Mart Design System & Anti-Slop Specification

## 1. Traditional Palette & Color Tokens
Locked 5-Color Traditional Palette plus 3 computed structural mixes. Zero other hex colors allowed.

- midnight: #091433 (0x091433) - primary dark ground, evening sky, HUD panel ground, dark ink on parchment
- forest: #394f3d (0x394f3d) - store shelves, Indiranagar trees, stocked and delivered positive state
- parchment: #ebd6b4 (0xebd6b4) - primary light ink, receipt and ticket ground, warm kirana floor
- terracotta: #9c451b (0x9c451b) - primary CTA, active station highlight, player scooter body, Filter Coffee Rush boost
- oxblood: #561118 (0x561118) - chaos event alert ground, UPI down, danger state, Silk Board barricades
- surface: #14203f (0x14203f) - midnight + 8 percent parchment (elevated flat panel, road asphalt)
- border: #363b4d (0x363b4d) - midnight + 20 percent parchment (1px structural hairline)
- muted: #a79c8e (0xa79c8e) - parchment mixed 30 percent toward midnight (eyebrow and secondary ink, road lane lines)

## 2. WCAG Contrast Pairings
- parchment on midnight: 12.56:1 (Passes AAA)
- midnight on parchment: 12.56:1 (Passes AAA)
- parchment on oxblood: 10.08:1 (Passes AAA)
- parchment on forest: 5.98:1 (Passes AA)
- parchment on terracotta: 4.69:1 (Passes AA)

## 3. Three.js Material Color Table (PALETTE_THREE)
For use in `src/types/contracts.ts` and `src/scene/`:
```ts
export const PALETTE_THREE = {
  midnight: 0x091433,
  forest: 0x394f3d,
  parchment: 0xebd6b4,
  terracotta: 0x9c451b,
  oxblood: 0x561118,
  surface: 0x14203f,
  border: 0x363b4d,
  muted: 0xa79c8e,
};
```

## 4. Typography
- JetBrains Mono: Headings, HUD numerals, tabular-nums, eyebrows (12px uppercase 0.08em), buttons, wordmark.
- IBM Plex Sans: Body text, customer dialogue, receipts.

## 5. Flat Geometry & Radii
- Flat surfaces: 1px solid border (`border-border` or `border-parchment`), 1px hairline row dividers. No cards inside cards.
- Radii: strictly `rounded-[4px]` for buttons, chips, and bars; strictly `rounded-[10px]` for cards, panels, and modals.
- Banned radius classes: `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-3xl`, `rounded-full`.

## 6. Icons & Visual Identity
- Icons: `lucide-react` with `strokeWidth={1.75}`.
- MosaicMark: 9x9 grid, center cell (4,4) empty.
- Numbered lists: `01`, `02`, `03`, `04` mono indices plus 8px square spacing.

## 7. Anti-Slop & Banned Patterns
- Banned: CSS gradients (`bg-gradient-`, `linear-gradient`, `radial-gradient`), `backdrop-blur`, `shadow-*`, `drop-shadow`, `animate-bounce`, `animate-ping`, default Tailwind color classes (`slate-`, `gray-`, `red-`, `green-`, `blue-`, etc.), rogue `#hex` or `0x...` colors outside the 8 tokens, Unicode emojis, em-dashes and en-dashes.
- Motion: 120ms to 200ms ease-out transitions, respecting `prefers-reduced-motion`.
- Code header: `// Engineered by uncoalesced` required at the top of every `.ts` and `.tsx` file.
- Automated gate: `npm run lint:design` via `scripts/check-design.mjs`.
