# KOKO AGENTIC — Square Particle Grid

The global background uses a slightly larger, evenly spaced matrix of square particles. The base matrix is intentionally charcoal-first with a subtle soft-white tint so white headings and body copy remain readable.

Cursor response is localized to a small neighborhood (88 px desktop / 58 px mobile), with a short, subtle trail. Interactive particles use only muted silver-white with restrained blue and sage undertones; no bright white cursor particles are painted over text. Displacement is gentle and the effect quickly settles back into the grid.

The grid is cached in a backing canvas. Pointer movement redraws only a bounded neighborhood, with a 30 FPS cap and a low device-pixel-ratio cap. Animation stops when the pointer leaves or the browser tab is hidden.

The same assets are loaded by the Next.js landing page and injected into retained static browser-tool pages by `scripts/sync-koko-source.mjs`.
