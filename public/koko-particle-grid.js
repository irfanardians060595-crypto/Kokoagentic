(() => {
  'use strict';

  const GLOBAL_KEY = '__KOKO_PARTICLE_GRID_V2__';
  if (window[GLOBAL_KEY] || !document.body) return;
  window[GLOBAL_KEY] = true;

  // One lightweight canvas is shared by the homepage and every retained board page.
  const canvas = document.createElement('canvas');
  canvas.id = 'koko-particle-grid-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('role', 'presentation');
  canvas.className = 'koko-particle-grid-canvas';
  document.body.prepend(canvas);

  const context = canvas.getContext('2d', { alpha: true, desynchronized: true });
  if (!context) return;
  const baseCanvas = document.createElement('canvas');
  const baseContext = baseCanvas.getContext('2d', { alpha: true });
  if (!baseContext) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const lowPowerHint = window.innerWidth < 760 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || Boolean(navigator.connection && navigator.connection.saveData);
  // Premium neutral palette: crisp silver highlights with a restrained blue-gray undertone.
  const palette = {
    silver: [236, 241, 248],
    blueGray: [154, 178, 209],
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const fract = (value) => value - Math.floor(value);
  const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453123);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let spacing = 12.2;
  let dotSize = 2.4;
  let frameInterval = 1000 / 30;
  let frameId = 0;
  let lastFrameTime = 0;
  let elapsed = 0;
  let previousTime = 0;
  let disposed = false;
  let particles = [];
  let gridColumns = 0;
  let gridRows = 0;

  const pointer = {
    x: -1000,
    y: -1000,
    previousX: -1000,
    previousY: -1000,
    directionX: 1,
    directionY: 0,
    inside: false,
    lastMove: 0,
  };

  function makeTunnelParticles() {
    // A regular square matrix is projected out from a vanishing point. Each
    // particle keeps its grid identity while its depth advances toward camera.
    const columns = width < 760 ? 19 : 35;
    const rows = width < 760 ? 11 : 20;
    particles = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < columns; col += 1) {
        const nx = ((col / (columns - 1)) * 2 - 1) * (0.88 + hash(col + 5, row + 8) * 0.12);
        const ny = ((row / (rows - 1)) * 2 - 1) * (0.88 + hash(col + 12, row + 4) * 0.12);
        particles.push({
          nx,
          ny,
          phase: hash(col + 83, row + 211),
          size: 1.45 + hash(col + 319, row + 79) * 0.9,
          tone: hash(col + 23, row + 37) < 0.78 ? 'silver' : 'blueGray',
        });
      }
    }
  }

  function drawBaseGrid() {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    dpr = Math.min(width < 760 ? 0.92 : 1.08, Math.max(1, window.devicePixelRatio || 1));
    // Larger square dots are easier to see on mobile. Wider spacing plus fewer
    // moving perspective particles offsets the added contrast cost.
    spacing = width < 760 ? 12 : 14;
    dotSize = width < 760 ? 2.25 : 2.55;
    frameInterval = width < 760 || lowPowerHint ? 1000 / 21 : 1000 / 30;

    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    baseCanvas.width = pixelWidth;
    baseCanvas.height = pixelHeight;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    baseContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    baseContext.clearRect(0, 0, width, height);
    gridColumns = Math.ceil(width / spacing) + 1;
    gridRows = Math.ceil(height / spacing) + 1;

    for (let row = 0; row < gridRows; row += 1) {
      const y = row * spacing + 1.5;
      for (let col = 0; col < gridColumns; col += 1) {
        const x = col * spacing + 1.5;
        const noise = hash(col, row);
        const alpha = 0.145 + noise * 0.095;
        const color = noise < 0.68 ? palette.silver : palette.blueGray;
        const size = dotSize * (0.88 + noise * 0.25);
        baseContext.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha.toFixed(3)})`;
        baseContext.fillRect(x, y, size, size);
      }
    }
    makeTunnelParticles();
    renderStill();
  }

  function drawTunnelField(now) {
    if (reducedMotion || particles.length === 0) return;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const spreadX = width * 0.56;
    const spreadY = height * 0.56;
    const speed = width < 760 ? 0.115 : 0.135;

    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalCompositeOperation = 'screen';
    for (const particle of particles) {
      const depth = (particle.phase + elapsed * speed) % 1;
      // A perspective field expands out from the vanishing point toward the viewer.
      const breathing = 1 + Math.sin(elapsed * 0.42 + particle.phase * Math.PI * 2) * 0.012;
      const scale = (0.075 + depth * 1.28) * breathing;
      const driftX = Math.sin(elapsed * 0.16 + particle.phase * 5.2) * (width < 760 ? 1.1 : 1.8);
      const driftY = Math.cos(elapsed * 0.13 + particle.phase * 4.1) * (width < 760 ? 0.8 : 1.25);
      const x = centerX + particle.nx * spreadX * scale + driftX;
      const y = centerY + particle.ny * spreadY * scale + driftY;
      if (x < -5 || x > width + 5 || y < -5 || y > height + 5) continue;

      // Each dot has a slow individual shimmer; no flashes or high-contrast white bursts.
      const near = depth * depth;
      const shimmer = 0.88 + (Math.sin(elapsed * 1.18 + particle.phase * 6.283) + 1) * 0.06;
      const size = particle.size * (0.78 + depth * 0.96) * shimmer;
      const alpha = (0.075 + near * 0.17) * shimmer;
      const color = palette[particle.tone];
      context.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha.toFixed(3)})`;
      context.fillRect(x, y, size, size);
    }
    context.restore();
  }

  function drawAmbientMotion(now) {
    if (reducedMotion) return;
    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalCompositeOperation = 'screen';

    // Two broad, slow-moving ambient fields add depth without placing glow on top of text.
    const mobile = width < 760;
    const glowX = width * (0.22 + Math.sin(elapsed * 0.075) * 0.12);
    const glowY = height * (0.28 + Math.cos(elapsed * 0.062) * 0.07);
    const glowRadius = Math.max(150, Math.min(width, height) * (mobile ? 0.42 : 0.5));
    const blueGlow = context.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
    blueGlow.addColorStop(0, 'rgba(132, 164, 207, 0.065)');
    blueGlow.addColorStop(0.42, 'rgba(132, 164, 207, 0.028)');
    blueGlow.addColorStop(1, 'rgba(112, 145, 190, 0)');
    context.fillStyle = blueGlow;
    context.fillRect(0, 0, width, height);

    const silverX = width * (0.78 - Math.sin(elapsed * 0.052) * 0.09);
    const silverY = height * (0.72 + Math.cos(elapsed * 0.058) * 0.055);
    const silverRadius = Math.max(130, Math.min(width, height) * 0.34);
    const silverGlow = context.createRadialGradient(silverX, silverY, 0, silverX, silverY, silverRadius);
    silverGlow.addColorStop(0, 'rgba(226, 234, 245, 0.034)');
    silverGlow.addColorStop(1, 'rgba(205, 216, 231, 0)');
    context.fillStyle = silverGlow;
    context.fillRect(0, 0, width, height);

    // A low-energy diagonal sheen travels slowly across the grid like a studio light.
    const travel = (elapsed * (mobile ? 20 : 28)) % (width + height + 360);
    const sweepX = travel - height - 180;
    const sheen = context.createLinearGradient(sweepX, 0, sweepX + height * 0.85, height);
    sheen.addColorStop(0, 'rgba(205, 216, 231, 0)');
    sheen.addColorStop(0.46, 'rgba(226, 234, 245, 0.016)');
    sheen.addColorStop(0.52, 'rgba(154, 178, 209, 0.043)');
    sheen.addColorStop(0.58, 'rgba(226, 234, 245, 0.012)');
    sheen.addColorStop(1, 'rgba(205, 216, 231, 0)');
    context.fillStyle = sheen;
    context.fillRect(0, 0, width, height);
    context.restore();
  }

  function drawCursorField(now) {
    if (!pointer.inside || reducedMotion) return;
    const idle = now - pointer.lastMove;
    const decay = clamp(1 - idle / 620, 0, 1);
    if (decay <= 0) return;

    const radius = width < 760 ? 58 : 88;
    const ux = pointer.directionX;
    const uy = pointer.directionY;
    const left = clamp(pointer.x - radius - 40, 0, width);
    const top = clamp(pointer.y - radius - 24, 0, height);
    const right = clamp(pointer.x + radius + 40, 0, width);
    const bottom = clamp(pointer.y + radius + 24, 0, height);

    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.globalCompositeOperation = 'destination-out';
    const mask = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, radius + 7);
    mask.addColorStop(0, 'rgba(0,0,0,0.74)');
    mask.addColorStop(0.58, 'rgba(0,0,0,0.43)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = mask;
    context.fillRect(left, top, right - left, bottom - top);

    context.globalCompositeOperation = 'screen';
    const colStart = Math.max(0, Math.floor((left - spacing) / spacing));
    const colEnd = Math.min(gridColumns - 1, Math.ceil((right + spacing) / spacing));
    const rowStart = Math.max(0, Math.floor((top - spacing) / spacing));
    const rowEnd = Math.min(gridRows - 1, Math.ceil((bottom + spacing) / spacing));

    for (let row = rowStart; row <= rowEnd; row += 1) {
      const py = row * spacing + 1.5;
      const dy = py - pointer.y;
      for (let col = colStart; col <= colEnd; col += 1) {
        const px = col * spacing + 1.5;
        const dx = px - pointer.x;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance > radius + 8) continue;
        const radial = clamp(1 - distance / radius, 0, 1);
        const behind = -(dx * ux + dy * uy);
        const across = Math.abs(dx * uy - dy * ux);
        const plume = behind > 0
          ? Math.exp(-(across * across) / (2 * 25 * 25)) * Math.exp(-behind / 72)
          : 0;
        const influence = Math.max(Math.pow(radial, 1.55), plume * 0.42) * decay;
        if (influence < 0.035) continue;

        const safeDistance = Math.max(1, distance);
        const nx = dx / safeDistance;
        const ny = dy / safeDistance;
        const wave = Math.sin(distance * 0.052 - now * 0.0042) * 1.15 * radial;
        const swirl = (1.45 * radial + 0.65 * plume) * decay;
        const push = (0.78 * radial + 0.46 * plume) * decay;
        const offsetX = nx * (push + wave) - ny * swirl;
        const offsetY = ny * (push + wave) + nx * swirl;
        const noise = hash(col + 13, row + 29);
        const color = noise < 0.68 ? palette.silver : palette.blueGray;
        const alpha = clamp(0.055 + influence * 0.18, 0, 0.235);
        const size = dotSize * (0.88 + influence * 0.34 + noise * 0.06);
        context.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha.toFixed(3)})`;
        context.fillRect(px + offsetX, py + offsetY, size, size);
      }
    }
    context.restore();
  }

  function renderStill() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.clearRect(0, 0, canvas.width, canvas.height);
    // A sub-pixel camera drift gives the static matrix a subtle parallax feel.
    const driftX = reducedMotion ? 0 : Math.sin(elapsed * 0.095) * dpr * 1.6;
    const driftY = reducedMotion ? 0 : Math.cos(elapsed * 0.082) * dpr * 1.1;
    context.drawImage(baseCanvas, driftX, driftY);
  }

  function stop() {
    if (frameId) window.cancelAnimationFrame(frameId);
    frameId = 0;
    previousTime = 0;
  }

  function frame(now) {
    frameId = 0;
    if (disposed || document.hidden) return;
    if (lastFrameTime && now - lastFrameTime < frameInterval) {
      frameId = window.requestAnimationFrame(frame);
      return;
    }
    const dt = previousTime ? Math.min(0.05, (now - previousTime) / 1000) : 0;
    previousTime = now;
    lastFrameTime = now;
    elapsed += dt;

    renderStill();
    drawTunnelField(now);
    drawAmbientMotion(now);
    drawCursorField(now);
    frameId = window.requestAnimationFrame(frame);
  }

  function scheduleFrame() {
    if (!frameId && !disposed && !document.hidden && !reducedMotion) {
      frameId = window.requestAnimationFrame(frame);
    }
  }

  function onPointerMove(event) {
    if (event.pointerType === 'touch' && !finePointer) return;
    const x = event.clientX;
    const y = event.clientY;
    const dx = x - pointer.previousX;
    const dy = y - pointer.previousY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 0.4) {
      const length = Math.max(1, distance);
      const nextX = dx / length;
      const nextY = dy / length;
      pointer.directionX = pointer.directionX * 0.62 + nextX * 0.38;
      pointer.directionY = pointer.directionY * 0.62 + nextY * 0.38;
      const directionLength = Math.sqrt(pointer.directionX ** 2 + pointer.directionY ** 2) || 1;
      pointer.directionX /= directionLength;
      pointer.directionY /= directionLength;
    }
    pointer.previousX = x;
    pointer.previousY = y;
    pointer.x = x;
    pointer.y = y;
    pointer.inside = true;
    pointer.lastMove = performance.now();
    scheduleFrame();
  }

  function onPointerLeave() {
    pointer.inside = false;
  }

  function onResize() {
    stop();
    pointer.inside = false;
    pointer.previousX = -1000;
    pointer.previousY = -1000;
    drawBaseGrid();
    scheduleFrame();
  }

  function onVisibilityChange() {
    stop();
    pointer.inside = false;
    if (!document.hidden) {
      drawBaseGrid();
      scheduleFrame();
    }
  }

  drawBaseGrid();
  window.addEventListener('resize', onResize, { passive: true });
  if (finePointer && !reducedMotion) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
  if (!reducedMotion) scheduleFrame();
})();
