# KOKO AGENTIC v0.3.0 — revision status

## Implemented in this ZIP
- Updated KOKO homepage palette: charcoal, graphite, electric blue, muted green and soft white.
- Added KOKO intro overlay with five-second timer, progress indicator and Skip button. It uses the user-provided still image with camera/brightness motion treatment.
- Updated product version, README and setup instructions.
- Reworked the source-sync script and MCP identity patching in this revision; details are in `scripts/sync-koko-source.mjs`.
- Token-specific hourly-burn/Ledger/Supply surfaces are designated to be disabled until KOKO has its own token/fee/treasury configuration. Generic user-directed burn of a selected token remains distinct.

## Important limitations
- This environment cannot resolve GitHub archive downloads, so the pinned original web and MCP archives were not downloaded into this ZIP. The `npm run koko:sync` first-run step fetches those pinned archives on a computer/build environment with internet access.
- Full Next.js install/build and browser testing are not verified here.
- Live RPC/router/wallet transaction flows and GitHub Actions need runtime verification after the first source sync. Do not use real funds before testing with a low-value/test wallet.
- The attached intro file is a PNG image despite its `.gif` filename; no source video/animated frames were provided. The intro animates the still image for five seconds.

## Legal note
The original MIT copyright/license notices are retained. The actual on-chain token ticker/contract/ABI and other protocol identifiers are not renamed or represented as KOKO-owned assets.
