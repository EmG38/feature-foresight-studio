const COLORS = ["#7c3aed", "#8b5cf6", "#a855f7", "#c026d3", "#c4b5fd", "#f5b83d", "#10b981"];
const PIECES = 150;
const DURATION = 1800;

/** One burst of confetti from both sides of the screen, above any open pop-up. Off for reduced motion. */
export function fireConfetti() {
  if (typeof window === "undefined" || !window.matchMedia) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset["confetti"] = "";
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100";
  ctx.scale(dpr, dpr);
  document.body.appendChild(canvas);

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? -10 : w + 10,
      y: h * rand(0.55, 0.8),
      vx: (left ? 1 : -1) * w * rand(0.25, 1.25),
      vy: -h * rand(0.6, 1.5),
      width: rand(6, 11),
      height: rand(8, 15),
      angle: rand(0, Math.PI * 2),
      spin: rand(-9, 9),
      flip: rand(4, 10),
      round: i % 5 === 0,
      color: COLORS[i % COLORS.length]!,
    };
  });

  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    const t = now - start;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    if (t >= DURATION) {
      canvas.remove();
      return;
    }
    ctx.globalAlpha = Math.min(1, (DURATION - t) / 500);
    for (const p of pieces) {
      const drag = Math.exp(-1.7 * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + h * 1.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      // Squash on one axis so each piece looks like paper turning over.
      ctx.scale(1, Math.cos((t / 1000) * p.flip));
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.width / 2, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
      ctx.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // A background tab pauses frames; never leave the canvas behind.
  window.setTimeout(() => canvas.remove(), DURATION + 1500);
}
