// Midnight Arcade ambient motion & playful easter eggs (loaded on every site page):
//
// - High-DPI living Midnight Arcade backdrop on <canvas class="sky-canvas">:
//   * Subtle perspective arcade horizon floor that glides with time & scroll
//   * 45-degree game-cartridge circuit traces with traveling luminous data pulses
//   * Floating crisp vector arcade poly-tiles (mini tetromino wireframes, crosshairs,
//     diamonds, rings, chevrons) across 3 parallax depth planes (mouse + scroll)
//   * Backlit micro-dot spotlight following the mouse cursor (--cur-x / --cur-y)
// - Click any empty patch of page: pops a spinning arcade coin ("+1", every tenth
//   is a "1UP") AND sends a glowing shockwave ripple across the circuit backdrop.
// - Konami code (↑ ↑ ↓ ↓ ← → ← → B A) rains coins with a toast.
// - Footer's CONTINUE? counts down from 9 once visible, then GAME OVER / INSERT COIN.
//
// Everything is decorative, aria-hidden, pauses when the tab is hidden, and renders
// a single calm static frame under prefers-reduced-motion.

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const fineMouse = matchMedia("(hover: hover) and (pointer: fine)");

const PALETTE = ["#ff5636", "#ffc233", "#3de092", "#58b8ff", "#c299ff"] as const;

interface Point { x: number; y: number; }

interface CircuitTrace {
  pts: Point[];       // normalized viewport coordinates (0..1)
  lengths: number[];  // cumulative normalized segment lengths
  total: number;
  depth: number;      // parallax weight
  color: string;
  pulseT: number;     // -0.4..1.4 progress along trace
  pulseSpeed: number;
  boost: number;      // 0..1 extra illumination from clicks/hover
}

type ShapeKind = "cross" | "diamond" | "ring" | "tetroL" | "tetroT" | "chevron" | "pixel";

interface ArcadeMotif {
  x: number;          // normalized 0..1
  y: number;          // normalized 0..1
  vx: number;         // normalized drift velocity / sec
  vy: number;
  pushX: number;      // transient click-shockwave offset in px
  pushY: number;
  kind: ShapeKind;
  size: number;
  depth: number;      // 0.25 (far), 0.55 (mid), 0.92 (near)
  color: string;
  alpha: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  glow: number;
}

interface FloorRunner {
  rail: number;       // -7..7
  z: number;          // 0 (horizon) .. 1 (foreground)
  speed: number;
  dir: 1 | -1;
  color: string;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  alpha: number;
}

/** Deterministic PRNG so the circuit layout feels designed and reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTraces(width: number): CircuitTrace[] {
  const rand = mulberry32(202612);
  const narrow = width < 920;
  const count = narrow ? 6 : 14;
  const traces: CircuitTrace[] = [];

  for (let i = 0; i < count; i++) {
    const onLeft = i % 2 === 0;
    const depth = i % 3 === 0 ? 0.85 : 0.48;
    const x0 = onLeft ? 0.01 + rand() * 0.06 : 0.93 + rand() * 0.06;
    const y0 = 0.08 + ((Math.floor(i / 2) + 0.25 + rand() * 0.45) / Math.ceil(count / 2)) * 0.62;
    const dir = onLeft ? 1 : -1;
    const leg1 = (narrow ? 0.04 : 0.06) + rand() * (narrow ? 0.04 : 0.075);
    const diag = (narrow ? 0.025 : 0.032) + rand() * 0.032;
    const dy = (rand() < 0.5 ? -1 : 1) * diag * 1.15;
    const leg2 = (narrow ? 0.035 : 0.045) + rand() * (narrow ? 0.035 : 0.075);

    const pts: Point[] = [
      { x: x0, y: y0 },
      { x: x0 + dir * leg1, y: y0 },
      { x: x0 + dir * (leg1 + diag), y: Math.max(0.05, Math.min(0.76, y0 + dy)) },
      { x: x0 + dir * (leg1 + diag + leg2), y: Math.max(0.05, Math.min(0.76, y0 + dy)) },
    ];
    if (rand() > 0.55) {
      const last = pts[pts.length - 1];
      pts.push({ x: last.x, y: Math.max(0.05, Math.min(0.76, last.y + (dy > 0 ? 0.055 : -0.055))) });
    }

    const lengths = [0];
    let total = 0;
    for (let k = 1; k < pts.length; k++) {
      total += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y);
      lengths.push(total);
    }

    traces.push({
      pts,
      lengths,
      total: Math.max(total, 0.001),
      depth,
      color: PALETTE[i % PALETTE.length],
      pulseT: -0.35 + rand() * 1.6,
      pulseSpeed: 0.14 + rand() * 0.14,
      boost: 0,
    });
  }
  return traces;
}

function buildMotifs(width: number): ArcadeMotif[] {
  const rand = mulberry32(198409);
  const narrow = width < 920;
  const count = narrow ? 14 : 30;
  const kinds: ShapeKind[] = ["cross", "diamond", "ring", "tetroL", "tetroT", "chevron", "pixel", "cross", "pixel"];
  const depths = [0.26, 0.55, 0.9];
  const motifs: ArcadeMotif[] = [];

  for (let i = 0; i < count; i++) {
    // Bias richer motifs to the outer margins; keep a sparse sprinkle across the upper sky.
    const edge = i % 4 !== 0;
    const x = edge
      ? (i % 2 === 0 ? 0.02 + rand() * 0.16 : 0.82 + rand() * 0.16)
      : 0.2 + rand() * 0.6;
    const y = 0.06 + rand() * 0.7;
    const depth = depths[i % depths.length];
    const kind = kinds[Math.floor(rand() * kinds.length)];
    motifs.push({
      x,
      y,
      vx: (rand() - 0.5) * 0.0045 * (0.6 + depth),
      vy: (-0.0025 - rand() * 0.004) * (0.6 + depth),
      pushX: 0,
      pushY: 0,
      kind,
      size: (kind === "pixel" ? 3 : kind === "cross" ? 6 : 8) + rand() * 5 * (0.65 + depth * 0.5),
      depth,
      color: PALETTE[i % PALETTE.length],
      alpha: (edge ? 0.22 : 0.12) + rand() * 0.16,
      phase: rand() * Math.PI * 2,
      rot: rand() * Math.PI * 2,
      rotSpeed: (rand() - 0.5) * 0.24,
      glow: 0,
    });
  }
  return motifs;
}

function buildRunners(): FloorRunner[] {
  const rand = mulberry32(42077);
  return Array.from({ length: 5 }, (_, i) => ({
    rail: Math.round((rand() - 0.5) * 12),
    z: rand(),
    speed: 0.16 + rand() * 0.18,
    dir: rand() < 0.5 ? 1 : -1,
    color: PALETTE[i % PALETTE.length],
  }));
}

/** Attenuate brightness smoothly inside the center reading column so cards & prose stay crisp. */
function centerCalm(px: number, width: number): number {
  if (width < 1120) return 0.72;
  const distFromCenter = Math.abs(px - width * 0.5);
  const halfCol = Math.min(width * 0.42, 560);
  if (distFromCenter >= halfCol) return 1;
  const t = distFromCenter / halfCol;
  return 0.34 + 0.66 * (t * t);
}

function sampleTrace(trace: CircuitTrace, t: number): Point {
  const clamped = Math.max(0, Math.min(1, t));
  const target = clamped * trace.total;
  for (let i = 1; i < trace.pts.length; i++) {
    if (target <= trace.lengths[i] || i === trace.pts.length - 1) {
      const segLen = Math.max(0.0001, trace.lengths[i] - trace.lengths[i - 1]);
      const f = (target - trace.lengths[i - 1]) / segLen;
      return {
        x: trace.pts[i - 1].x + (trace.pts[i].x - trace.pts[i - 1].x) * f,
        y: trace.pts[i - 1].y + (trace.pts[i].y - trace.pts[i - 1].y) * f,
      };
    }
  }
  return trace.pts[0];
}

function drawMotif(ctx: CanvasRenderingContext2D, m: ArcadeMotif, px: number, py: number, alpha: number): void {
  ctx.save();
  ctx.translate(px, py);
  if (m.kind !== "pixel" && m.kind !== "chevron") ctx.rotate(m.rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.strokeStyle = m.color;
  ctx.fillStyle = m.color;
  ctx.lineWidth = 1.4;
  ctx.lineCap = "square";
  ctx.lineJoin = "miter";

  const s = m.size;
  switch (m.kind) {
    case "pixel": {
      const r = Math.max(2, s * 0.55);
      ctx.fillRect(-r * 0.5, -r * 0.5, r, r);
      break;
    }
    case "cross": {
      const r = s * 0.55;
      ctx.beginPath();
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.stroke();
      break;
    }
    case "diamond": {
      const r = s * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "ring": {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case "chevron": {
      const r = s * 0.36;
      ctx.beginPath();
      ctx.moveTo(-r * 1.3, -r); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(-r * 1.3, r);
      ctx.moveTo(r * 0.1, -r); ctx.lineTo(r * 1.2, 0); ctx.lineTo(r * 0.1, r);
      ctx.stroke();
      break;
    }
    case "tetroL": {
      const c = Math.max(4, s * 0.42);
      ctx.strokeRect(-c, -c * 1.5, c, c);
      ctx.strokeRect(-c, -c * 0.5, c, c);
      ctx.strokeRect(-c, c * 0.5, c, c);
      ctx.strokeRect(0, c * 0.5, c, c);
      break;
    }
    case "tetroT": {
      const c = Math.max(4, s * 0.42);
      ctx.strokeRect(-c * 1.5, -c * 0.5, c, c);
      ctx.strokeRect(-c * 0.5, -c * 0.5, c, c);
      ctx.strokeRect(c * 0.5, -c * 0.5, c, c);
      ctx.strokeRect(-c * 0.5, c * 0.5, c, c);
      break;
    }
  }
  ctx.restore();
}

// ---- Living Midnight Arcade Backdrop Controller ----

const sky = document.querySelector<HTMLElement>(".sky");
const canvas = sky?.querySelector<HTMLCanvasElement>(".sky-canvas") ?? null;
const shockwaves: Shockwave[] = [];
let triggerPulseNear: ((x: number, y: number, color: string) => void) | null = null;

if (sky && canvas) {
  const ctx = canvas.getContext("2d");
  if (ctx) {
    let w = innerWidth;
    let h = innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, 2);
    let traces = buildTraces(w);
    let motifs = buildMotifs(w);
    const runners = buildRunners();

    let mx = 0, my = 0, tmx = 0, tmy = 0;
    let curX = -999, curY = -999, curActive = false;
    let sy = scrollY, tsy = scrollY;
    let floorPhase = 0;
    let raf = 0;
    let lastTime = performance.now();

    const resize = () => {
      const prevNarrow = w < 920;
      w = innerWidth;
      h = innerHeight;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if ((w < 920) !== prevNarrow) {
        traces = buildTraces(w);
        motifs = buildMotifs(w);
      }
    };

    const renderFrame = (dt: number, now: number) => {
      // Smoothly ease pointer & scroll parallax
      mx += (tmx - mx) * Math.min(1, dt * 5.5);
      my += (tmy - my) * Math.min(1, dt * 5.5);
      const prevSy = sy;
      sy += (tsy - sy) * Math.min(1, dt * 7.5);
      const scrollDelta = sy - prevSy;
      const clampedSy = Math.min(sy, 2600);

      // Update CSS parallax offsets for ambient blooms
      sky.style.setProperty("--mx", mx.toFixed(4));
      sky.style.setProperty("--my", my.toFixed(4));
      sky.style.setProperty("--sy", `${clampedSy.toFixed(1)}px`);

      ctx.clearRect(0, 0, w, h);

      // 1. Perspective Synth-Arcade Horizon Floor (bottom ~27% of viewport)
      const horizonY = h * 0.74 + my * -14 - Math.min(clampedSy * 0.018, 28);
      const floorH = h - horizonY + 12;
      const vpX = w * 0.5 + mx * -46;

      // Soft horizon atmospheric glow line
      const hGrad = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + floorH * 0.55);
      hGrad.addColorStop(0, "rgba(88, 184, 255, 0)");
      hGrad.addColorStop(0.38, "rgba(88, 184, 255, 0.055)");
      hGrad.addColorStop(0.54, "rgba(255, 86, 54, 0.045)");
      hGrad.addColorStop(1, "rgba(17, 18, 22, 0)");
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, horizonY - 26, w, floorH * 0.55 + 26);

      // Hairline horizon seam
      const seam = ctx.createLinearGradient(0, horizonY, w, horizonY);
      seam.addColorStop(0, "rgba(88, 184, 255, 0)");
      seam.addColorStop(0.2, "rgba(88, 184, 255, 0.16)");
      seam.addColorStop(0.5, "rgba(255, 194, 51, 0.2)");
      seam.addColorStop(0.8, "rgba(61, 224, 146, 0.16)");
      seam.addColorStop(1, "rgba(61, 224, 146, 0)");
      ctx.strokeStyle = seam;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.stroke();

      // Perspective radiating rails
      const railSpan = w < 720 ? 5 : 8;
      const spreadBottom = Math.max(w * 0.17, 155);
      ctx.lineWidth = 1;
      for (let r = -railSpan; r <= railSpan; r++) {
        const bx = vpX + r * spreadBottom;
        const distFade = Math.max(0.18, 1 - Math.abs(r) / (railSpan + 2));
        const rGrad = ctx.createLinearGradient(vpX, horizonY, bx, h);
        rGrad.addColorStop(0, "rgba(116, 130, 168, 0)");
        rGrad.addColorStop(0.25, `rgba(116, 130, 168, ${(0.08 * distFade).toFixed(3)})`);
        rGrad.addColorStop(1, `rgba(116, 130, 168, ${(0.18 * distFade).toFixed(3)})`);
        ctx.strokeStyle = rGrad;
        ctx.beginPath();
        ctx.moveTo(vpX + r * 14, horizonY);
        ctx.lineTo(bx, h + 6);
        ctx.stroke();
      }

      // Scrolling horizontal depth lines (driven gently by time + page scroll)
      floorPhase = (floorPhase + dt * 0.22 + scrollDelta * 0.0014) % 1;
      if (floorPhase < 0) floorPhase += 1;
      const rows = 9;
      for (let i = 0; i < rows; i++) {
        const raw = (i + floorPhase) / rows;
        const depthT = Math.pow(raw, 2.25);
        const y = horizonY + depthT * floorH;
        const alpha = 0.02 + depthT * 0.16;
        ctx.strokeStyle = `rgba(116, 130, 168, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Glowing signal runners along the perspective floor rails
      for (const runner of runners) {
        runner.z += dt * runner.speed * runner.dir;
        if (runner.z > 1.15 || runner.z < -0.15) {
          runner.dir = runner.z > 1.15 ? -1 : 1;
          runner.z = runner.dir === 1 ? -0.1 : 1.1;
          runner.rail = Math.max(-railSpan + 1, Math.min(railSpan - 1, Math.round((Math.random() - 0.5) * railSpan * 1.6)));
        }
        const zHead = Math.max(0.01, Math.min(1, runner.z));
        const zTail = Math.max(0.01, Math.min(1, runner.z - runner.dir * 0.13));
        const tH = Math.pow(zHead, 2.25);
        const tT = Math.pow(zTail, 2.25);
        const xH = vpX + runner.rail * (14 + (spreadBottom - 14) * tH);
        const yH = horizonY + tH * floorH;
        const xT = vpX + runner.rail * (14 + (spreadBottom - 14) * tT);
        const yT = horizonY + tT * floorH;
        const vis = Math.sin(zHead * Math.PI);
        if (vis > 0.05) {
          const g = ctx.createLinearGradient(xT, yT, xH, yH);
          g.addColorStop(0, "rgba(0,0,0,0)");
          g.addColorStop(1, runner.color);
          ctx.save();
          ctx.globalAlpha = vis * 0.65;
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.6 + tH * 1.2;
          ctx.beginPath();
          ctx.moveTo(xT, yT);
          ctx.lineTo(xH, yH);
          ctx.stroke();
          ctx.fillStyle = "#f8f5ec";
          ctx.beginPath();
          ctx.arc(xH, yH, 1.3 + tH * 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 2. 45-degree Game-Cartridge Circuit Traces & Traveling Signal Packets
      for (const tr of traces) {
        tr.pulseT += dt * tr.pulseSpeed;
        if (tr.pulseT > 1.55) tr.pulseT = -0.55 - Math.random() * 0.6;
        tr.boost = Math.max(0, tr.boost - dt * 1.4);

        const ox = mx * -26 * tr.depth;
        const oy = my * -18 * tr.depth - clampedSy * 0.06 * tr.depth;

        // Check cursor proximity to endpoints for gentle interactive glow
        if (curActive) {
          const pEnd = tr.pts[tr.pts.length - 1];
          const ex = pEnd.x * w + ox;
          const ey = pEnd.y * h + oy;
          const d = Math.hypot(curX - ex, curY - ey);
          if (d < 170) tr.boost = Math.max(tr.boost, (1 - d / 170) * 0.85);
        }

        const midPt = tr.pts[Math.floor(tr.pts.length / 2)];
        const calmF = centerCalm(midPt.x * w + ox, w);
        const baseAlpha = (0.12 + tr.boost * 0.24) * calmF;

        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < tr.pts.length; i++) {
          const px = tr.pts[i].x * w + ox;
          const py = tr.pts[i].y * h + oy;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = tr.boost > 0.2 ? tr.color : "#8991a3";
        ctx.globalAlpha = baseAlpha;
        ctx.lineWidth = 1.25;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();

        // Solder pads at start and end of trace
        for (const endIdx of [0, tr.pts.length - 1]) {
          const px = tr.pts[endIdx].x * w + ox;
          const py = tr.pts[endIdx].y * h + oy;
          const nearPulse = endIdx === 0 ? Math.max(0, 1 - Math.abs(tr.pulseT) * 4) : Math.max(0, 1 - Math.abs(tr.pulseT - 1) * 4);
          ctx.globalAlpha = (0.24 + tr.boost * 0.45 + nearPulse * 0.45) * calmF;
          ctx.fillStyle = "#111216";
          ctx.strokeStyle = tr.boost > 0.2 || nearPulse > 0.15 ? tr.color : "#8991a3";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Traveling luminous data packet along trace
        if (tr.pulseT >= 0 && tr.pulseT <= 1) {
          const head = sampleTrace(tr, tr.pulseT);
          const tail = sampleTrace(tr, Math.max(0, tr.pulseT - 0.16));
          const hx = head.x * w + ox;
          const hy = head.y * h + oy;
          const tx = tail.x * w + ox;
          const ty = tail.y * h + oy;
          const edgeFade = Math.sin(tr.pulseT * Math.PI);
          const grad = ctx.createLinearGradient(tx, ty, hx, hy);
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(1, tr.color);
          ctx.globalAlpha = (0.35 + edgeFade * 0.5) * calmF;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          ctx.globalAlpha = (0.45 + edgeFade * 0.55) * calmF;
          ctx.fillStyle = "#f8f5ec";
          ctx.beginPath();
          ctx.arc(hx, hy, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. Floating Vector Arcade Poly-Tiles & Micro-Sparks (3 Parallax Depths)
      for (const m of motifs) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.rot += m.rotSpeed * dt;
        if (m.x < -0.04) m.x = 1.04;
        if (m.x > 1.04) m.x = -0.04;
        if (m.y < -0.04) m.y = 0.78;
        if (m.y > 0.8) m.y = -0.03;

        // Dampen click-shockwave push smoothly
        m.pushX *= Math.pow(0.08, dt);
        m.pushY *= Math.pow(0.08, dt);
        m.glow = Math.max(0, m.glow - dt * 1.6);

        const bob = Math.sin(now * 0.0012 + m.phase) * 5 * m.depth;
        const px = m.x * w + mx * -32 * m.depth + m.pushX;
        const py = m.y * h + bob + my * -22 * m.depth - clampedSy * 0.1 * m.depth + m.pushY;

        // Subtle cursor hover illumination & gentle magnetic drift
        let extraX = 0, extraY = 0;
        if (curActive) {
          const dx = px - curX;
          const dy = py - curY;
          const d = Math.hypot(dx, dy);
          if (d < 150 && d > 1) {
            const f = (1 - d / 150);
            m.glow = Math.max(m.glow, f * 0.65);
            extraX = (dx / d) * f * 10 * m.depth;
            extraY = (dy / d) * f * 10 * m.depth;
          }
        }

        const calmF = centerCalm(px + extraX, w);
        const alpha = (m.alpha + m.glow * 0.42) * calmF;
        drawMotif(ctx, m, px + extraX, py + extraY, alpha);
      }

      // 4. Interactive Click Shockwave Ripples
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += dt * 310;
        sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
        if (sw.alpha <= 0.01) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = sw.alpha * 0.55;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();

        if (sw.r > 18) {
          ctx.globalAlpha = sw.alpha * 0.25;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.r * 0.68, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    triggerPulseNear = (x: number, y: number, color: string) => {
      shockwaves.push({ x, y, r: 8, maxR: 210, color, alpha: 1 });
      // Nudge nearby floating arcade tiles softly outward & brighten them
      for (const m of motifs) {
        const px = m.x * w;
        const py = m.y * h;
        const dx = px - x;
        const dy = py - y;
        const d = Math.hypot(dx, dy);
        if (d < 260 && d > 1) {
          const force = (1 - d / 260) * 28 * m.depth;
          m.pushX += (dx / d) * force;
          m.pushY += (dy / d) * force;
          m.glow = Math.min(1, m.glow + 0.9);
        }
      }
      // Fire a fresh luminous data packet on the closest circuit traces
      for (const tr of traces) {
        const p = tr.pts[0];
        if (Math.hypot(p.x * w - x, p.y * h - y) < 380) {
          tr.boost = 1;
          if (tr.pulseT < 0 || tr.pulseT > 1) tr.pulseT = 0;
        }
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (document.hidden || calm.matches) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt, now);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (calm.matches) {
        renderFrame(0, performance.now());
        canvas.classList.add("is-ready");
        return;
      }
      if (!raf && !document.hidden) {
        lastTime = performance.now();
        raf = requestAnimationFrame(loop);
      }
      canvas.classList.add("is-ready");
    };

    resize();
    start();

    addEventListener("resize", () => {
      resize();
      if (calm.matches) renderFrame(0, performance.now());
    }, { passive: true });

    addEventListener("scroll", () => {
      tsy = scrollY;
      if (calm.matches) renderFrame(0, performance.now());
    }, { passive: true });

    if (fineMouse.matches) {
      addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        curX = event.clientX;
        curY = event.clientY;
        curActive = true;
        tmx = (curX / Math.max(1, w) - 0.5) * 2;
        tmy = (curY / Math.max(1, h) - 0.5) * 2;
        sky.style.setProperty("--cur-x", `${curX}px`);
        sky.style.setProperty("--cur-y", `${curY}px`);
        sky.classList.add("has-cursor");
      }, { passive: true });

      addEventListener("pointerleave", () => {
        curActive = false;
        tmx = 0;
        tmy = 0;
        sky.classList.remove("has-cursor");
      }, { passive: true });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!document.hidden) {
        start();
      }
    });
  }
}

// ---- Playful clicks: spinning arcade coin + circuit shockwave on empty space ----

const EMPTY = "html, body, main, .section, .home-open, .home-arcade, .home-how, .topic-grid, .arcade-head, .diorama-section, .posts, .foot, .page-head";

let coins = Number(sessionStorage.getItem("dq-coins")) || 0;

function popCoin(x: number, y: number): void {
  coins += 1;
  try { sessionStorage.setItem("dq-coins", String(coins)); } catch { /* private mode */ }
  const coin = document.createElement("i");
  coin.className = "coin-pop";
  coin.setAttribute("aria-hidden", "true");
  const up = coins % 10 === 0;
  if (up) coin.classList.add("is-up");
  coin.dataset.say = up ? "1UP" : "+1";
  coin.style.left = `${x}px`;
  coin.style.top = `${y}px`;
  document.body.append(coin);
  coin.addEventListener("animationend", (event) => { if (event.animationName === "coin-up") coin.remove(); });
  triggerPulseNear?.(x, y, up ? "#3de092" : "#ffc233");
}

const isEmpty = (target: EventTarget | null) => (target as Element | null)?.matches?.(EMPTY) ?? false;

addEventListener("click", (event) => {
  if (calm.matches || event.button !== 0 || event.detail === 0) return;
  if (!isEmpty(event.target)) return;
  const selection = getSelection();
  if (selection && !selection.isCollapsed) return;
  popCoin(event.clientX, event.clientY);
});

// ---- Konami code ----

const CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let heard = 0;

function cheat(): void {
  if (document.querySelector(".arcade-toast")) return;
  const toast = document.createElement("div");
  toast.className = "arcade-toast";
  toast.setAttribute("role", "status");
  toast.innerHTML = "<b>CHEAT ACCEPTED</b>+99 coins. There's no cheat code for learning to code, though.<br>Good thing the games are fun.";
  document.body.append(toast);
  setTimeout(() => toast.remove(), 6000);
  if (calm.matches) return;
  triggerPulseNear?.(innerWidth * 0.5, innerHeight * 0.35, "#ff5636");
  for (let i = 0; i < 40; i++) {
    const coin = document.createElement("i");
    coin.className = "coin-rain";
    coin.setAttribute("aria-hidden", "true");
    coin.style.left = `${Math.random() * 100}vw`;
    coin.style.setProperty("--fall", `${1.6 + Math.random() * 1.6}s`);
    coin.style.setProperty("--wait", `${Math.random() * 1.8}s`);
    coin.style.setProperty("--sway", `${(Math.random() - 0.5) * 80}px`);
    document.body.append(coin);
    coin.addEventListener("animationend", (event) => { if (event.animationName === "coin-fall") coin.remove(); });
  }
}

addEventListener("keydown", (event) => {
  const field = (event.target as Element).closest?.("input, textarea, select, [contenteditable]");
  if (field) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  heard = key === CODE[heard] ? heard + 1 : key === CODE[0] ? 1 : 0;
  if (heard === CODE.length) {
    heard = 0;
    cheat();
  }
});

// ---- Footer CONTINUE? countdown ----

const go = document.querySelector<HTMLAnchorElement>(".continue");
const face = go?.querySelector<HTMLElement>("[aria-hidden]");
if (go && face) {
  let left = 9, timer = 0;
  const show = () => {
    go.classList.toggle("is-over", left === 0);
    go.classList.toggle("is-coin", left < 0);
    face.innerHTML = left > 0 ? `CONTINUE? <b>${left}</b>` : left === 0 ? "GAME OVER" : "INSERT COIN";
  };
  const tick = () => {
    left -= 1;
    show();
    if (left < 0) { clearInterval(timer); timer = 0; }
  };
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !timer && left > 0) timer = setInterval(tick, 1000);
    else if (!entry.isIntersecting && timer) { clearInterval(timer); timer = 0; }
  }, { threshold: 1 }).observe(go);
  go.addEventListener("click", (event) => {
    event.preventDefault();
    left = 9;
    show();
    scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
  });
}
