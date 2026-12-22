# KOKO AGENTIC v0.3.0 — verification notes

## Checks completed for the current Square Particle Grid refresh

- `public/koko-particle-grid.js`: Node syntax check passed.
- `scripts/sync-koko-source.mjs`: Node syntax check passed after updating static-page asset injection.
- `app/layout.tsx`: updated to load the shared particle-grid stylesheet and one global renderer.
- The source-sync helper inserts the same particle-grid CSS/JS into all retained static browser-tool pages, including neutral Ledger and Shade pages.
- The former line-based `koko-flow-field.js` / CSS assets are removed from the current package.
- `app/koko/page.tsx` still omits the two previously requested homepage sections (“Read the network” and “Ask the network”).
- The intro component, 8-second intro video and centered Oxanium scramble-title behavior are unchanged from the accepted intro package.
- The square-particle renderer uses a cached base grid; cursor movement updates only a bounded region, with a 30 FPS cap and a DPR cap of 1.15.
- Particle-grid interaction stops when the pointer leaves or the browser tab is hidden. `prefers-reduced-motion` and touch-only devices receive the static grid without cursor animation.

## Not verified in this environment

- A Chromium screenshot attempt timed out, so visual browser rendering and live cursor feel were not certified here.
- Full `npm install`, Next.js production build and the first-run `npm run koko:sync` were not run. Source synchronization requires internet access to the pinned GitHub archives.
- End-to-end interaction of all 17 tools, live RPC, wallet approvals, simulation, transaction submission, Canopy indexing and MCP handshake still require local testing.

## Visual intent

The supplied reference recording shows a dense regular field of small square dots, with a localized cursor-reactive plume that briefly displaces and brightens nearby squares. This package implements that behavior as a custom KOKO renderer using Electric Blue, Muted Green and Soft White. It is not a direct copy of the source website's proprietary implementation or the unavailable Framer module.

## Contrast refinement
- Desktop cursor influence radius: 88 px (previously 225 px).
- Mobile cursor influence radius: 58 px (previously 150 px).
- Cursor plume tail: 38 px desktop / 24 px mobile (previously 135 px / 70 px).
- Base matrix opacity and canvas opacity reduced; interactive highlights no longer use white.
- Visual browser rendering remains unverified in this environment; user screenshot should be used for final visual confirmation.

## Time-tunnel motion and X header update
- `public/koko-particle-grid.js`: Node syntax check passed after adding the outward-moving square-particle perspective layer.
- `scripts/sync-koko-source.mjs`: Node syntax check passed; a sample upstream X/Twitter profile link rewrites to `https://x.com/Kokoagentic`.
- `app/koko/page.tsx`: TypeScript/JSX transpile passed with the new X header icon.
- `app/globals.css`, `public/koko-brand.css`, and `app/koko-particle-grid.css`: PostCSS parsing passed.
- Interactive hover/focus highlight rules are present in both the React homepage stylesheet and the stylesheet injected into synchronized board/tool pages.
- Full Next.js build and live browser rendering remain unverified in this environment; local runtime testing is still required.

## Hero Quick Ask integration checks (2026-12-22)
- TSX syntax transpilation: passed for `app/koko/page.tsx`, `components/HeroQuickAsk.tsx`, and `app/layout.tsx`.
- Source-sync JavaScript syntax: passed for `scripts/sync-koko-source.mjs`.
- Model catalogue logic: mirrors the pinned `DEMO.aimodel` Model module (`/api/v1/models`, `supported_parameters` contains `tools`, board-compatible free classification, live input/output prices, context and All/Free/Under $1/1M+ filters).
- Read-only function surface: six KOKO MCP tools only (`latest_block`, `wallet_balance`, `token_info`, `token_price`, `contract_verified`, `stock_drift`). No wallet signing or transaction tools are exposed by Hero Quick Ask.
- BYOK flow: OpenRouter key and model selection are scoped to the active tab via `sessionStorage`; request is sent from the browser directly to OpenRouter. The source-sync patch makes both the original Tools Board Model module (`DEMO.aimodel`) and Agent console read/write the same tab-scoped key and model ID.
- ZIP/Next.js production build and live OpenRouter/RPC runtime requests were not run in this environment; no OpenRouter API key is available here and external network access is restricted.

## 2026-12-22 — Hero Quick Ask Full Width + Intro Playback Reliability + Headline Update

- Updated the intro session marker from `koko-intro-seen-v2` to `koko-intro-seen-v3` across the server cookie check, intro component, and hero scramble listener so stale v2 browser state no longer skips this release's intro.
- Intro duration now starts only after the 8-second MP4 actually begins playback. Muted autoplay is explicitly requested; if a browser blocks it, a visible `PLAY INTRO` fallback is shown. Skip remains available.
- Confirmed `public/koko-intro.mp4` is H.264, 1280×720, 24 fps, and exactly 8.0 seconds.
- Replaced the hero title with “Koko Agentic Autonomous Intelligence in Action” and retained its character-scramble reveal after intro completion.
- Reflowed the hero into a headline/mascot row with the Quick Ask panel at full content width beneath it, before Network Statistics.
- TypeScript TSX transpilation passed for the changed components and page/layout files. CSS parsing passed (322 rules). Particle-grid JavaScript syntax check passed.
- Full Next.js build was not run: `npm install` timed out in this environment, leaving framework dependencies unavailable. Browser screenshot automation also timed out, so final visual verification remains to be done on the user's local machine.


## Recovery patch checks
- Baseline: `KOKO-AGENTIC-v0.3.0-HERO-VIDEO-RED-CTA(1).zip`.
- Command Orbit replacement boundary ends immediately before the original tool-menu builder; Four Ways In, filters and tool routes remain in the original script.
- Shared token CA validation accepts only `null` or a 40-hex `0x` address and publishes the same JSON to the Board.
- Intro no longer uses cookies or sessionStorage to decide visibility; it appears on every homepage mount and cannot be silently skipped by stale browser flags.
- Source sync script syntax and synthetic patched-board JavaScript syntax were checked. Full Next.js build and runtime browser checks still require dependency installation and running the app locally.

## Homepage Four Ways In mirror (2026-12-22)

- Added the same four Board groups (Trade, Build agents, Get paid, Check anything) to the homepage.
- Confirmed placement in React source is after `.metrics` and before `#agents` / KOKO Modules.
- Confirmed all 17 item links match existing Next.js rewrite routes for the static Board.
- Responsive styles include 4-column desktop, 2-column tablet and 1-column mobile layouts.
- Full Next.js build/browser test remains pending in the local runtime.


## 2026-12-22 — Premium particle motion and mobile video playback

- `public/koko-particle-grid.js`: Node syntax check passed. The renderer keeps one cached base canvas, increases square-dot size/contrast, adds slow perspective drift, per-dot shimmer, two low-opacity ambient glows and a diagonal sheen. Mobile is capped at 21 FPS with fewer moving dots; desktop remains capped at 30 FPS.
- `app/koko-particle-grid.css` and `public/koko-particle-grid.css` are synchronized and parsed successfully.
- `components/KokoIntro.tsx`: TSX transpile passed. Phones (up to 760 px) select an 8-second 640x360 H.264 / 18 FPS mobile intro (about 0.44 MB); desktop keeps the original 1280x720 / 24 FPS intro. The intro video is paused before the completion event starts the hero video.
- `app/koko/page.tsx`: TSX transpile passed. The transparent hero WebM now uses `preload=none` and starts only after `koko:intro:complete`; it pauses when offscreen or when the tab is hidden, and resumes when visible.
- The mobile hero WebM test encode was intentionally not used because inspection showed an opaque black background (it would hide the website background). The accepted transparent WebM remains the source.
- WebP posters were generated for the intro and hero to reduce poster downloads.
- The strict ChatLine updater regression test passed; the previous Vercel type error fix remains present.
- Full Next.js production build and live browser playback were not run in this environment. A headless Chromium screenshot attempt timed out, so the final playback feel must still be checked on a real phone.
