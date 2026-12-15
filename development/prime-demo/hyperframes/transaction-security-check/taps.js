// The tap guide and the curves, as in the priority-support composition:
// compose.mjs / taps.mjs drawn per frame (radius 14 pt, white 0.46, ring
// #A8B3AE 0.28, 0.85 s), and cubic-bezier easings solved per frame.
(function () {
  globalThis.cubicBezier = function cubicBezier(x1, y1, x2, y2) {
    const a = (p1, p2) => 1 - 3 * p2 + 3 * p1;
    const b = (p1, p2) => 3 * p2 - 6 * p1;
    const c = (p1) => 3 * p1;
    const at = (t, p1, p2) => ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t;
    const slope = (t, p1, p2) =>
      3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1);
    return (x) => {
      if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1;
      let t = x;
      for (let i = 0; i < 8; i += 1) {
        const s = slope(t, x1, x2);
        if (Math.abs(s) < 1e-6) break;
        t -= (at(t, x1, x2) - x) / s;
      }
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 20 && Math.abs(at(t, x1, x2) - x) > 1e-6; i += 1) {
        if (at(t, x1, x2) < x) lo = t;
        else hi = t;
        t = (lo + hi) / 2;
      }
      return at(t, y1, y2);
    };
  };

  const TAP = { radius: 14, opacity: 0.46, ringOpacity: 0.28, duration: 0.85 };
  const ANIM = {
    fadeIn: 0.07,
    pressEnd: 0.18,
    shrink: 0.08,
    ringStart: 0.1,
    ringGrow: 1.15,
    fadeOut: 0.24,
  };
  // How long a cut-short guide (clearBy) takes to fade out before it.
  const TAP_CLEAR = 0.1;
  const smooth = (v) => {
    const c = Math.min(1, Math.max(0, v));
    return c * c * (3 - 2 * c);
  };
  // Feather and ring width in output px (taps.mjs works in 3x source px).
  const SRC_TO_OUT = 816 / 1179;

  // taps: [{ at, x, y (pt), clearBy? }]; screen: its [left, top] in px.
  globalThis.createTapGuide = function createTapGuide({
    canvas,
    taps,
    screen,
    k,
  }) {
    const ctx = canvas.getContext('2d');
    return function draw(time) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const tap of taps) {
        const t = time - tap.at;
        if (t >= 0 && t <= TAP.duration) {
          const r0src = (TAP.radius * 1179) / 393;
          const r0 = r0src * SRC_TO_OUT;
          const feather = Math.max(1.15, r0src * 0.14) * SRC_TO_OUT;
          const ringHalf = Math.max(1.35, r0src * 0.16) * SRC_TO_OUT;
          const fadeOutStart = Math.max(0, TAP.duration - ANIM.fadeOut);
          const env =
            smooth(t / ANIM.fadeIn) *
            (1 - smooth((t - fadeOutStart) / (TAP.duration - fadeOutStart))) *
            (tap.clearBy === undefined
              ? 1
              : 1 - smooth((time - (tap.clearBy - TAP_CLEAR)) / TAP_CLEAR));
          const coreR = r0 * (1 - ANIM.shrink * smooth(t / ANIM.pressEnd));
          const u = Math.min(
            1,
            Math.max(0, (t - ANIM.ringStart) / (TAP.duration - ANIM.ringStart)),
          );
          const ringEase = 1 - (1 - u) * (1 - u);
          const ringR = coreR + r0 * ANIM.ringGrow * ringEase;
          const fillA = TAP.opacity * env * (1 - 0.45 * ringEase);
          const ringA = TAP.ringOpacity * env * (1 - ringEase);
          const cx = screen[0] + tap.x * k;
          const cy = screen[1] + tap.y * k;
          // Ring under the fill, as taps.mjs composites fill over ring.
          const ring = ctx.createRadialGradient(
            cx,
            cy,
            Math.max(0, ringR - ringHalf),
            cx,
            cy,
            ringR + ringHalf,
          );
          ring.addColorStop(0, 'rgba(168,179,174,0)');
          ring.addColorStop(0.5, `rgba(168,179,174,${ringA})`);
          ring.addColorStop(1, 'rgba(168,179,174,0)');
          ctx.fillStyle = ring;
          ctx.beginPath();
          ctx.arc(cx, cy, ringR + ringHalf, 0, Math.PI * 2);
          ctx.fill();
          const inner = Math.max(0, coreR - feather / 2);
          const fill = ctx.createRadialGradient(
            cx,
            cy,
            inner,
            cx,
            cy,
            coreR + feather / 2,
          );
          fill.addColorStop(0, `rgba(255,255,255,${fillA})`);
          fill.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(cx, cy, coreR + feather / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
  };
})();
