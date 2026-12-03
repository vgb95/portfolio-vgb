/* =========================================================
   Glitch / censored portrait
   - Grayscale by default, colour on hover (CSS filter)
   - Pixel-mosaic over the face + "REDACTED" eye bar
   - Random slice displacement + RGB split bursts
   No getImageData is used, so it also works from file://
   ========================================================= */
(() => {
  const frame = document.getElementById('portrait');
  if (!frame) return;

  const cv = frame.querySelector('.portrait-canvas');
  const fx = frame.querySelector('.portrait-fx');
  const ctx = cv.getContext('2d');
  const fctx = fx.getContext('2d');
  const faceBox = frame.querySelector('.hud-face');
  const faceLabel = frame.querySelector('[data-cycle]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Source-image coordinates (assets/me.jpeg is 768×1024) ---- */
  // Frame is 3:4. The crop is slightly wider than 3:4 so the image gets a
  // subtle ~10% horizontal squeeze (slimmer silhouette, taller look).
  const CROP = { x: 164, y: 300, w: 604, h: 724 };
  const FACE = { x: 551, y: 398, w: 66,  h: 100 };   // area to pixelate
  const EYES = { x: 538, y: 444, w: 92,  h: 22  };   // censor bar

  const img = new Image();
  img.decoding = 'async';
  img.src = 'assets/me.jpeg';

  let W = 0, H = 0, dpr = 1, sx = 1, sy = 1;
  const base = document.createElement('canvas');
  const red = document.createElement('canvas');
  const cyan = document.createElement('canvas');
  const tiny = document.createElement('canvas');
  const bctx = base.getContext('2d');
  const tctx = tiny.getContext('2d');

  const pct = (v, o, len) => ((v - o) / len) * 100;
  // place HUD face box (percentages, independent of size)
  if (faceBox) {
    faceBox.style.left = pct(FACE.x - 6, CROP.x, CROP.w) + '%';
    faceBox.style.top = pct(FACE.y - 6, CROP.y, CROP.h) + '%';
    faceBox.style.width = (FACE.w + 12) / CROP.w * 100 + '%';
    faceBox.style.height = (FACE.h + 12) / CROP.h * 100 + '%';
  }

  // src rect -> canvas rect
  const map = (r) => ({ x: (r.x - CROP.x) * sx, y: (r.y - CROP.y) * sy, w: r.w * sx, h: r.h * sy });

  function tint(target, color) {
    target.width = W; target.height = H;
    const c = target.getContext('2d');
    c.drawImage(base, 0, 0);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = color;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
  }

  function resize() {
    const rect = frame.getBoundingClientRect();
    if (!rect.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(rect.width * dpr);
    H = Math.round(rect.height * dpr);
    sx = W / CROP.w;
    sy = H / CROP.h;
    [cv, fx, base].forEach((c) => { c.width = W; c.height = H; });
    bctx.drawImage(img, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, W, H);
    tint(red, '#ff0000');
    tint(cyan, '#00ffff');
    draw(performance.now(), true);
  }

  /* ---- Noise texture for the grain overlay ---- */
  (function makeNoise() {
    const n = document.createElement('canvas');
    n.width = n.height = 140;
    const c = n.getContext('2d');
    const d = c.createImageData(140, 140);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
    const el = frame.querySelector('.portrait-noise');
    if (el) el.style.backgroundImage = `url(${n.toDataURL()})`;
  })();

  /* ---- Glitch state ---- */
  let burstUntil = 0;
  let nextBurst = performance.now() + 1200;
  let hover = false;
  let pointerY = 0.5;
  let lastMove = 0;
  let mosaicPhase = 0;

  frame.addEventListener('pointerenter', () => { hover = true; burstUntil = performance.now() + 380; });
  frame.addEventListener('pointerleave', () => { hover = false; });
  frame.addEventListener('pointermove', (e) => {
    const r = frame.getBoundingClientRect();
    pointerY = (e.clientY - r.top) / r.height;
    const now = performance.now();
    if (now - lastMove > 90 && Math.random() < 0.35) burstUntil = Math.max(burstUntil, now + 120);
    lastMove = now;
  });
  // touch: tap toggles colour
  frame.addEventListener('click', () => {
    frame.classList.toggle('is-color');
    burstUntil = performance.now() + 450;
  });

  const rand = (a, b) => a + Math.random() * (b - a);

  function drawMosaic(t, intensity) {
    const f = map(FACE);
    // block size breathes slowly; jumps during glitch
    const baseBlock = 5.5 + Math.sin(mosaicPhase) * 1.5;
    const block = Math.max(4, (baseBlock + (intensity > 0 ? rand(0, 5) : 0)) * dpr);
    const cols = Math.max(2, Math.ceil(f.w / block));
    const rows = Math.max(2, Math.ceil(f.h / block));
    tiny.width = cols; tiny.height = rows;
    tctx.drawImage(img, FACE.x, FACE.y, FACE.w, FACE.h, 0, 0, cols, rows);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, cols, rows, f.x, f.y, cols * block, rows * block);
    ctx.imageSmoothingEnabled = true;

    // a few "dead" pixels flicker on the mosaic
    const dead = intensity > 0 ? 6 : 2;
    for (let i = 0; i < dead; i++) {
      const cx = f.x + Math.floor(rand(0, cols)) * block;
      const cy = f.y + Math.floor(rand(0, rows)) * block;
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.85)' : 'rgba(255,255,255,.35)';
      ctx.fillRect(cx, cy, block, block);
    }
  }

  function drawEyeBar(t, intensity) {
    const e = map(EYES);
    const jitter = intensity > 0 ? rand(-6, 6) * dpr : 0;
    const strips = intensity > 0 ? 3 : 1;
    const sh = e.h / strips;
    for (let i = 0; i < strips; i++) {
      const off = strips > 1 ? rand(-8, 8) * dpr : 0;
      ctx.fillStyle = '#050505';
      ctx.fillRect(e.x + jitter + off, e.y + i * sh, e.w, sh + 0.5);
    }
    // label
    const fs = Math.max(7 * dpr, e.h * 0.42);
    ctx.font = `600 ${fs}px ui-monospace, "SF Mono", Menlo, monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2f2f2';
    const txt = intensity > 0 && Math.random() < 0.5 ? '▓▓▓▓▓▓▓' : 'REDACTED';
    ctx.fillText(txt, e.x + e.w / 2 + jitter, e.y + e.h / 2 + dpr * 0.5);

    // red underline (on fx layer so it keeps its colour)
    fctx.fillStyle = 'rgba(255,42,85,.95)';
    fctx.fillRect(e.x + jitter, e.y + e.h + 1 * dpr, e.w * (0.35 + 0.65 * ((Math.sin(t / 600) + 1) / 2)), 1.5 * dpr);
  }

  function drawGlitch(intensity) {
    // horizontal slice displacement on the photo
    const slices = Math.round(rand(3, 9) * intensity) + 2;
    for (let i = 0; i < slices; i++) {
      const centre = hover ? pointerY * H : rand(0, H);
      const y = Math.max(0, Math.min(H - 4, centre + rand(-H * 0.25, H * 0.25)));
      const h = rand(2, 26) * dpr;
      const dx = rand(-24, 24) * dpr * intensity;
      ctx.drawImage(base, 0, y, W, h, dx, y, W, h);
    }
    // RGB split on the fx layer (screen blend)
    fctx.globalAlpha = 0.55 * intensity;
    const k = rand(3, 9) * dpr * intensity;
    const bands = Math.round(rand(2, 5));
    for (let i = 0; i < bands; i++) {
      const y = rand(0, H);
      const h = rand(10, 70) * dpr;
      fctx.drawImage(red, 0, y, W, h, -k, y, W, h);
      fctx.drawImage(cyan, 0, y, W, h, k, y, W, h);
    }
    fctx.globalAlpha = 1;
    // occasional solid glitch blocks
    if (Math.random() < 0.5) {
      fctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,42,85,.55)' : 'rgba(0,229,255,.45)';
      fctx.fillRect(rand(0, W * 0.8), rand(0, H), rand(20, 120) * dpr, rand(2, 6) * dpr);
    }
  }

  function draw(t, force) {
    if (!W) return;
    const glitching = t < burstUntil || (hover && Math.random() < 0.08);
    const intensity = glitching ? (hover ? 1 : 0.75) : 0;

    ctx.clearRect(0, 0, W, H);
    fctx.clearRect(0, 0, W, H);
    ctx.drawImage(base, 0, 0);

    if (intensity > 0) drawGlitch(intensity);
    drawMosaic(t, intensity);
    drawEyeBar(t, intensity);

    if (faceBox) {
      faceBox.style.transform = intensity > 0
        ? `translate(${rand(-4, 4)}px, ${rand(-2, 2)}px)`
        : 'translate(0,0)';
    }
  }

  /* ---- HUD label cycling ---- */
  const labels = ['ENCRYPTED', 'UNKNOWN', '0x7F3A·C91E', 'ACCESS DENIED', '██████', 'MATCH 0.00%'];
  let li = 0;
  if (faceLabel && !reduced) {
    setInterval(() => { li = (li + 1) % labels.length; faceLabel.textContent = labels[li]; }, 1700);
  }

  /* ---- Loop (≈30fps, paused offscreen) ---- */
  let visible = true;
  let last = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    if (!visible || t - last < 33) return;
    last = t;
    mosaicPhase += 0.03;
    if (t > nextBurst) {
      burstUntil = t + rand(140, 420);
      nextBurst = t + rand(1800, 4200);
    }
    draw(t);
  }

  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(frame);

  const start = () => {
    resize();
    frame.classList.add('is-ready');
    if (!reduced) requestAnimationFrame(loop);
  };
  if (img.complete && img.naturalWidth) start();
  else img.addEventListener('load', start);

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });
})();
