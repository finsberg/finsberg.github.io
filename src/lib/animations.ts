// Small canvas animations (ported from docs/superpowers/mockups/ap.js).
// Every animation runs only while visible and never under prefers-reduced-motion,
// where a single static frame is drawn instead.

/** Stylised cardiac action potential (mV) for phase in [0, 1). */
export function ap(p: number): number {
  if (p < 0.03) return -85 + (p / 0.03) * 125; // upstroke
  if (p < 0.06) return 40 - ((p - 0.03) / 0.03) * 25; // notch
  if (p < 0.32) return 15 - ((p - 0.06) / 0.26) * 15; // plateau
  if (p < 0.45) return -85 * (1 - Math.cos(((p - 0.32) / 0.13) * Math.PI)) / 2; // repolarisation
  return -85;
}

/** Stylised ECG lead (≈ mV, baseline 0, R peak ≈ 1) for phase in [0, 1): P, QRS and T waves as Gaussians. */
export function ecg(p: number): number {
  const g = (mu: number, sigma: number, a: number) => a * Math.exp(-((p - mu) ** 2) / (2 * sigma ** 2));
  return g(0.12, 0.022, 0.12) + g(0.232, 0.007, -0.1) + g(0.25, 0.008, 1.0) + g(0.268, 0.008, -0.22) + g(0.48, 0.04, 0.3);
}

export function animationAllowed({ reduced, visible }: { reduced: boolean; visible: boolean }): boolean {
  return !reduced && visible;
}

export type Anim = { start(): void; stop(): void };
type Draw = (t: number, ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function rgb(color: string): [number, number, number] {
  const m = color.match(/^#([0-9a-f]{6})$/i);
  if (!m) return [200, 68, 43];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Wraps a draw function in a resize-aware, start/stop-able rAF loop. Draws one static frame immediately. */
function loop(canvas: HTMLCanvasElement, draw: Draw, { lowRes = 0 } = {}): Anim {
  const ctx = canvas.getContext('2d')!;
  let raf = 0;
  let t0 = performance.now();
  let tPaused = 0;
  const size = () => {
    const w = canvas.clientWidth || 300, h = canvas.clientHeight || 150;
    if (lowRes) { canvas.width = lowRes; canvas.height = Math.max(1, Math.round((lowRes * h) / w)); }
    else { canvas.width = Math.round(w * devicePixelRatio); canvas.height = Math.round(h * devicePixelRatio); }
  };
  size();
  new ResizeObserver(() => { size(); if (!raf) draw(tPaused, ctx, canvas.width, canvas.height); }).observe(canvas);
  const frame = (now: number) => {
    tPaused = (now - t0) / 1000;
    draw(tPaused, ctx, canvas.width, canvas.height);
    raf = requestAnimationFrame(frame);
  };
  draw(0.35, ctx, canvas.width, canvas.height);
  return {
    start() { if (!raf) { t0 = performance.now() - tPaused * 1000; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}

type Wave = { f: (p: number) => number; min: number; max: number };
const AP_WAVE: Wave = { f: ap, min: -85, max: 40 };
const ECG_WAVE: Wave = { f: ecg, min: -0.25, max: 1.0 };

/** Sweeping "monitor" trace of repeated action potentials. */
export function sweepTrace(c: HTMLCanvasElement, o: { color?: string; period?: number; lw?: number; beats?: number } = {}, wave: Wave = AP_WAVE): Anim {
  const period = o.period ?? 1.6;
  return loop(c, (t, ctx, W, H) => {
    const color = o.color ?? cssVar('--accent');
    const span = (o.beats ?? 4) * period, head = (t % span) / span;
    const ap = wave.f;
    const y = (v: number) => H * 0.85 - ((v - wave.min) / (wave.max - wave.min)) * H * 0.7;
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = (o.lw ?? 1.6) * devicePixelRatio;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let pen = false;
    for (let x = 0; x <= W; x += 2) {
      const f = x / W;
      if (f > head && f < head + 0.04) { pen = false; continue; }
      const yy = y(ap(((f * span) % period) / period));
      pen ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
      pen = true;
    }
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(head * W, y(ap(((head * span) % period) / period)), 3.5 * devicePixelRatio, 0, 7);
    ctx.fill();
  });
}

/** Sweeping ECG monitor trace (the header animation). */
export function ecgTrace(c: HTMLCanvasElement, o: { color?: string; lw?: number } = {}): Anim {
  return sweepTrace(c, { period: 1, beats: 5, ...o }, ECG_WAVE);
}

/** Rotating spiral wave (phase field), blending page background → accent. */
export function waveField(c: HTMLCanvasElement, o: { speed?: number } = {}): Anim {
  let img: ImageData | null = null;
  return loop(c, (t, ctx, W, H) => {
    if (!img || img.width !== W || img.height !== H) img = ctx.createImageData(W, H);
    const [br, bg, bb] = rgb(cssVar('--bg'));
    const [ar, ag, ab] = rgb(cssVar('--accent'));
    const tt = t * (o.speed ?? 1) * 0.6;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const dx = i - W * 0.45, dy = j - H * 0.5;
      const phase = (((Math.atan2(dy, dx) / (2 * Math.PI) + Math.hypot(dx, dy) / 28 - tt) % 1) + 1) % 1;
      const v = (ap(phase) + 85) / 125;
      const k = (j * W + i) * 4;
      img.data[k] = br + (ar - br) * v; img.data[k + 1] = bg + (ag - bg) * v; img.data[k + 2] = bb + (ab - bb) * v; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, { lowRes: 96 });
}

/** Concentric "ventricle" mesh contracting with each beat. */
export function beatingMesh(c: HTMLCanvasElement, o: { color?: string } = {}): Anim {
  return loop(c, (t, ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    const squeeze = 1 - 0.12 * Math.max(0, Math.sin(t * 4)) ** 2;
    ctx.strokeStyle = o.color ?? cssVar('--accent');
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = devicePixelRatio;
    const cx = W / 2, cy = H * 0.42, R = Math.min(W, H) * 0.36;
    const pt = (ring: number, th: number): [number, number] => {
      const rr = R * (0.35 + ring * 0.11) * (ring < 3 ? squeeze * squeeze : squeeze);
      return [cx + rr * Math.cos(th) * 0.8, cy + rr * Math.sin(th) * (Math.sin(th) > 0 ? 1.45 : 0.9)];
    };
    for (let ring = 1; ring <= 6; ring++) {
      ctx.beginPath();
      for (let a = 0; a <= 64; a++) { const [x, y] = pt(ring, (a / 64) * Math.PI * 2); a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    for (let a = 0; a < 24; a++) {
      ctx.beginPath();
      for (let ring = 1; ring <= 6; ring++) { const [x, y] = pt(ring, (a / 24) * Math.PI * 2); ring > 1 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
}

/** Triangle mesh that refines and coarsens in a slow loop (FEniCS tools). */
export function meshRefine(c: HTMLCanvasElement, o: { color?: string } = {}): Anim {
  return loop(c, (t, ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    const level = Math.floor(((Math.sin(t * 0.8) + 1) / 2) * 3.999); // 0..3
    const n = 3 * 2 ** level;
    const pad = Math.min(W, H) * 0.12, side = Math.min(W, H) - 2 * pad;
    const x0 = (W - side) / 2, y0 = (H - side) / 2, d = side / n;
    ctx.strokeStyle = o.color ?? cssVar('--accent');
    ctx.lineWidth = devicePixelRatio;
    ctx.globalAlpha = 0.8;
    // Slight wobble so the mesh feels alive
    const wob = (i: number, j: number): [number, number] => {
      const inner = i > 0 && j > 0 && i < n && j < n;
      const s = inner ? Math.sin(t * 1.3 + i * 0.7 + j * 1.1) * d * 0.08 : 0;
      return [x0 + i * d + s, y0 + j * d - s];
    };
    ctx.beginPath();
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = wob(i, j), b = wob(i + 1, j), cc = wob(i + 1, j + 1), dd = wob(i, j + 1);
      ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...cc); ctx.lineTo(...dd); ctx.closePath();
      ctx.moveTo(...a); ctx.lineTo(...cc);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

const FACTORIES: Record<string, (c: HTMLCanvasElement) => Anim> = {
  trace: (c) => sweepTrace(c), ecg: (c) => ecgTrace(c), wave: waveField, mesh: beatingMesh, refine: meshRefine,
};

let observer: IntersectionObserver | null = null;
const anims = new Map<Element, { anim?: Anim; video?: HTMLVideoElement; visible: boolean }>();

/** Bind all canvas[data-anim] and video[data-autoplay] under root; play only while visible and motion is allowed. */
export function autoAnimate(root: ParentNode = document): void {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const apply = (el: Element) => {
    const s = anims.get(el);
    if (!s) return;
    const go = animationAllowed({ reduced: media.matches, visible: s.visible });
    if (s.anim) go ? s.anim.start() : s.anim.stop();
    if (s.video) go ? s.video.play().catch(() => {}) : s.video.pause();
  };
  observer ??= new IntersectionObserver((entries) => {
    for (const e of entries) { const s = anims.get(e.target); if (s) { s.visible = e.isIntersecting; apply(e.target); } }
  }, { rootMargin: '100px' });
  media.onchange = () => anims.forEach((_, el) => apply(el));

  root.querySelectorAll<HTMLCanvasElement>('canvas[data-anim]').forEach((c) => {
    if (anims.has(c)) return;
    const make = FACTORIES[c.dataset.anim ?? ''];
    if (!make) return;
    anims.set(c, { anim: make(c), visible: false });
    observer!.observe(c);
  });
  root.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => {
    if (anims.has(v)) return;
    v.muted = true;
    anims.set(v, { video: v, visible: false });
    observer!.observe(v);
  });
}

/** Stop and forget everything (before a view-transition swap). */
export function resetAnimations(): void {
  anims.forEach((s) => { s.anim?.stop(); s.video?.pause(); });
  anims.clear();
  observer?.disconnect();
  observer = null;
}
