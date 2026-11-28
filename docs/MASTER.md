# Namma Mart Master Architectural Source of Truth

## 1. Concept & Gameplay Loop
Namma Mart is a 60-minute hackathon sprint combining an Indiranagar kirana store management simulation (Supermarket Owner) with a high-speed Bangalore scooter delivery arcade challenge (Sole Scooter Delivery Driver) along the Indiranagar to Silk Board corridor. 

- Shift duration: 90 seconds.
- Win criteria: >= INR 6,500 revenue and >= 3.5 Google Maps stars.
- Inventory: 5 core items (`nandini_milk`, `maggi_masala`, `filter_coffee`, `lays_magic`, `tender_coconut`) plus Eclairs INR 2 cash change.
- Chaos events: Triggered every 20 seconds (`UPI_DOWN`, `RAIN_SURGE`, `SILK_BOARD_RUSH`).

## 2. 60-Minute Sprint Timeline
- Min 0-5: Setup workspace, dependencies, types, and contract verification.
- Min 5-40: Parallel builds on feature branches (`feat/rajeev-3d-world` and `feat/aaron-core-ui-audio`).
- Min 40-52: Joel integration in `src/App.tsx`, verifying both `gpu` and `low-spec` modes.
- Min 52-60: Cloudflare Pages deployment to `namma-mart.uncoalesced.com` and final quality assurance.

## 3. Zero-Overlap File Ownership Matrix
- Joel: Orchestration, `src/App.tsx`, build verification, Cloudflare deployment.
- Rajeev: 3D world, Three.js Indiranagar interior, Bangalore street, entities, input controller (`src/scene/`).
- Aaron: Core reducer, items, events, transport adapter, audio synthesizer, UI components (`src/core/`, `src/audio/`, `src/ui/`).

## 4. Spatial Coordinate Contract
- Store zone: x in [-8, 8], z in [-12, 0]; 5 shelves along z=-9 to -4; billing counter at (-4, -3); packing table at (4, -3); manager router and spill zone at (0, -6); storefront doorway and scooter dock at (0, 0).
- Street zone: 3 lanes x in [-4.5, 4.5], z from 0 to +180 with dropoff targets matching `order.dropoffDistanceM`.

## 5. QualityMode Contract
- `gpu`: Full Three.js lighting, soft shadows, particle effects, and high fidelity shaders.
- `low-spec`: Simplified lighting, flat materials, and disabled post-processing for seamless testing on non-GPU laptops.

## 6. Deployment Topology & Co-op Upgrade
- Static SPA deployment on Cloudflare Pages Free at `namma-mart.uncoalesced.com`.
- Post-sprint 1-to-4 player co-op upgrade path via `TransportAdapter` and Cloudflare Worker / Durable Object WebSocket relay.
