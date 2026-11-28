# Namma Mart Logo Assets (`assets/logo/`)

Drop canonical Namma Mart brand mark and wordmark files (`.svg`, `.png`) in this directory.

## Serving & Build Behavior
- Every non-`.md` file in `assets/logo/` is served at `/assets/logo/<filename>` in `vite dev` and `vite preview`, and copied into `dist/assets/logo/<filename>` by `centralAssetsPlugin` in `vite.config.ts`.
- `README.md` (and any other `.md` notes) are excluded from `dist/`.
- Current active favicon: `assets/logo/favicon.svg` (served at `/assets/logo/favicon.svg`).

## Design Rules (Mandatory)
- **Locked Traditional Palette only:** `#091433` (`midnight`), `#394f3d` (`forest`), `#ebd6b4` (`parchment`), `#9c451b` (`terracotta`), `#561118` (`oxblood`), `#14203f` (`surface`), `#363b4d` (`border`), `#a79c8e` (`muted`).
- **Flat geometry only:** zero gradients, zero drop-shadows, zero glow/blur filters.
- **Copy hygiene:** strictly `Namma Mart` / `namma mart`; zero banned slogans, zero emojis, zero em-dashes.
- **Verification:** after adding logo files, run `npm run lint:design`, `npx vitest run`, and `npm run build` in `E:\Z-Compiler\typescript\namma-mart` before opening a PR.
