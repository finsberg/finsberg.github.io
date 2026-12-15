// Shared helper: a stylised cardiac action potential, phase in [0,1)
function ap(p) {
  if (p < 0.03) return -85 + (p / 0.03) * 125;            // upstroke
  if (p < 0.06) return 40 - ((p - 0.03) / 0.03) * 25;      // notch
  if (p < 0.32) return 15 - ((p - 0.06) / 0.26) * 15;      // plateau
  if (p < 0.45) { const q = (p - 0.32) / 0.13; return 0 - 85 * (1 - Math.cos(q * Math.PI)) / 2; } // repolarisation
  return -85;
}

// Sweeping "monitor" trace on a canvas
function sweepTrace(canvas, { color = '#e4572e', bg = null, period = 1.6, lw = 2, glow = 0 } = {}) {
  const ctx = canvas.getContext('2d');
  function size() { canvas.width = canvas.clientWidth * devicePixelRatio; canvas.height = canvas.clientHeight * devicePixelRatio; }
  size(); addEventListener('resize', size);
  const t0 = performance.now();
  function frame(now) {
    const W = canvas.width, H = canvas.height, t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
    const span = 4 * period, head = (t % span) / span;
    ctx.lineWidth = lw * devicePixelRatio; ctx.strokeStyle = color; ctx.lineJoin = 'round';
    if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow * devicePixelRatio; }
    ctx.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const f = x / W; const tt = f * span;
      const v = ap((tt % period) / period);
      const y = H * 0.85 - ((v + 85) / 125) * H * 0.7;
      const ahead = f > head && f < head + 0.04;
      if (ahead) { ctx.moveTo(x, y); continue; }
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    // head dot
    const hx = head * W, hv = ap(((head * span) % period) / period), hy = H * 0.85 - ((hv + 85) / 125) * H * 0.7;
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(hx, hy, 3.5 * devicePixelRatio, 0, 7); ctx.fill();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Spiral-wave-like field (cheap: animated phase field), used as a stand-in for a simulation video
function waveField(canvas, { hue = 12, speed = 1, dark = false } = {}) {
  const ctx = canvas.getContext('2d'), N = 90;
  canvas.width = N; canvas.height = Math.round(N * canvas.clientHeight / Math.max(1, canvas.clientWidth)) || 60;
  const img = ctx.createImageData(canvas.width, canvas.height);
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000 * speed, W = canvas.width, H = canvas.height;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const dx = i - W * 0.45, dy = j - H * 0.5;
      const r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      const phase = ((th / (2 * Math.PI) + r / 28 - t * 0.6) % 1 + 1) % 1;
      const v = (ap(phase) + 85) / 125;
      const k = (j * W + i) * 4;
      const [R, G, B] = hsl(hue + 40 * (1 - v), 80, dark ? 8 + 52 * v : 96 - 46 * v);
      img.data[k] = R; img.data[k + 1] = G; img.data[k + 2] = B; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
function hsl(h, s, l) {
  s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [255 * f(0), 255 * f(8), 255 * f(4)];
}

// Pulsing mesh (stand-in for a beating-heart mechanics animation)
function beatingMesh(canvas, { color = '#e4572e', dark = false } = {}) {
  const ctx = canvas.getContext('2d');
  function size() { canvas.width = canvas.clientWidth * devicePixelRatio; canvas.height = canvas.clientHeight * devicePixelRatio; }
  size(); addEventListener('resize', size);
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const c = 1 - 0.12 * Math.max(0, Math.sin(t * 4)) ** 2;
    ctx.strokeStyle = color; ctx.globalAlpha = 0.85; ctx.lineWidth = 1 * devicePixelRatio;
    const cx = W / 2, cy = H * 0.42, R = Math.min(W, H) * 0.36;
    for (let ring = 1; ring <= 6; ring++) {
      ctx.beginPath();
      for (let a = 0; a <= 64; a++) {
        const th = a / 64 * Math.PI * 2;
        const rr = R * (0.35 + ring * 0.11) * (ring < 3 ? c * c : c);
        const x = cx + rr * Math.cos(th) * 0.8, y = cy + rr * Math.sin(th) * (Math.sin(th) > 0 ? 1.45 : 0.9);
        a ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    for (let a = 0; a < 24; a++) {
      const th = a / 24 * Math.PI * 2; ctx.beginPath();
      for (let ring = 1; ring <= 6; ring++) {
        const rr = R * (0.35 + ring * 0.11) * (ring < 3 ? c * c : c);
        const x = cx + rr * Math.cos(th) * 0.8, y = cy + rr * Math.sin(th) * (Math.sin(th) > 0 ? 1.45 : 0.9);
        ring > 1 ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
