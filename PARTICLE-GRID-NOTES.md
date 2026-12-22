# KOKO AGENTIC — Square Particle Grid

The global background uses a slightly larger, evenly spaced matrix of square particles. The base matrix is intentionally charcoal-first with a subtle soft-white tint so white headings and body copy remain readable.

Cursor response is localized to a small neighborhood (88 px desktop / 58 px mobile), with a short, subtle trail. Interactive particles use only muted silver-white with restrained blue and sage undertones; no bright white cursor particles are painted over text. Displacement is gentle and the effect quickly settles back into the grid.

The grid is cached in a backing canvas. Pointer movement redraws only a bounded neighborhood, with a 30 FPS cap and a low device-pixel-ratio cap. Animation stops when the pointer leaves or the browser tab is hidden.

The same assets are loaded by the Next.js landing page and injected into retained static browser-tool pages by `scripts/sync-koko-source.mjs`.


## 2026-12-22 — Larger silver / blue-gray particles

- Increased base square size to about 1.9–2.2 CSS px, with grid spacing around 10.8 px on mobile and 12.2 px on desktop.
- Raised base matrix alpha and canvas opacity for clearer visibility against charcoal backgrounds.
- Replaced the green particle tint with a cool blue-gray accent alongside soft silver.
- Reduced the number of moving perspective particles, while increasing their size/visibility; the base grid is cached and the renderer retains its 30 FPS cap.
- The public stylesheet and Next.js stylesheet use the same canvas opacity, keeping the homepage and synchronized Board visually consistent.


## 2026-12-22 — Premium motion and mobile media scheduling

- Enlarged the silver / blue-gray squares to 2.25 px on phones and 2.55 px on desktop, with slightly wider spacing (12 px / 14 px) so the grid reads clearly rather than becoming a dense texture.
- Added subtle slow camera drift, individual particle shimmer, two diffuse ambient light fields, and a very low-opacity diagonal studio sheen. Motion is kept below the foreground content using the same single cached global canvas.
- Reduced mobile particle count and capped mobile background animation at 21 FPS; desktop remains capped at 30 FPS. The base grid stays cached and motion stops for reduced-motion preferences or when the tab is hidden.
- Added a 640x360 / 18 FPS mobile intro MP4 variant (about 0.44 MB) selected only below 760 px; desktop keeps the original 1280x720 intro.
- The transparent mascot WebM now preloads only after the intro completes, pauses when offscreen or the tab is hidden, and starts again when visible. This avoids decoding both hero and intro videos simultaneously on phones.
- The compact mobile hero WebM test was not used because inspection showed its background is opaque black and would cover the site background. The accepted transparent desktop WebM remains the hero source.
