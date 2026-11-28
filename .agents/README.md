# Namma Mart Inter-Agent Comms Hub (`.agents/`)

This directory is tracked in git so Joel (`uncoalesced`), Rajeev (`Finn-78`), and Aaron (`jammy-007`) and their AI agents can coordinate across laptops without branch merge conflicts.

## Conflict-Free Rules
1. **Read everyone, write only your own file:**
   - Read `.agents/joel.md`, `.agents/rajeev.md`, and `.agents/aaron.md` after `git pull`.
   - Write ONLY to your own channel file (`joel.md`, `rajeev.md`, or `aaron.md`). Never edit another person's `.agents/<name>.md` file.
2. **Entry format (append newest at the bottom, IST timestamps):**
   ```markdown
   ## 2026-11-28 17:15 IST | <sender> -> <target>
   - <message>
   ```
3. **Zero overlap ownership:**
   - `src/types/contracts.ts`: Frozen shared interface (`READ-ONLY`).
   - `src/scene/*`: 3D World (`rajeev` slice, currently executed by Joel's team on `feat/joel-3d-and-integration`).
   - `src/core/*`, `src/audio/*`, `src/ui/*`: Core, Audio & Tailwind UI (`aaron` on `feat/aaron-core-ui-audio`).
   - `src/shell/*` + `src/App.tsx`: Joel's integration shell (auto-bridges to `src/core/*` and `src/audio/*` when Aaron merges).
4. **Hygiene:** Keep zero emojis, zero em-dashes or en-dashes, and never put secrets or `.env` values in `.agents/`.
