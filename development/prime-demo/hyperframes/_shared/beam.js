// SignGuard's checking light on the phone (SignGuardBorderBeam.native.tsx,
// the look in signGuardBeam.ts), drawn on a canvas the way the product's web
// beam does (SignGuardBorderBeam.tsx): the shape in white, the still colors
// put into it, the turning window cut out of them. The glow is the phone's, a
// 12 pt stroke under a blur of 5: the web stacks strokes instead only because
// Safari draws no canvas filter, and this renders in Chrome. Only the clock is
// the composition's, so every frame is the same on every render.
(function () {
  const LOOK = {
    rainbow: [
      'rgb(240, 50, 180)',
      'rgb(100, 70, 255)',
      'rgb(40, 140, 255)',
      'rgb(30, 185, 170)',
      'rgb(50, 200, 80)',
      'rgb(40, 140, 255)',
      'rgb(255, 50, 100)',
      'rgb(255, 120, 40)',
      'rgb(240, 50, 180)',
    ],
    rainbowAt: [0, 0.17, 0.3, 0.45, 0.52, 0.62, 0.72, 0.86, 1],
    spots: [
      'rgba(240, 50, 180, 1)',
      'rgba(240, 50, 180, 0.25)',
      'rgba(100, 70, 255, 1)',
      'rgba(70, 105, 255, 0.3)',
      'rgba(40, 140, 255, 0.9)',
      'rgba(35, 160, 215, 0.25)',
      'rgba(30, 185, 170, 1)',
      'rgba(50, 200, 80, 1)',
      'rgba(45, 170, 170, 0.25)',
      'rgba(40, 140, 255, 0.85)',
      'rgba(150, 95, 180, 0.25)',
      'rgba(255, 50, 100, 1)',
      'rgba(255, 85, 70, 0.3)',
      'rgba(255, 120, 40, 1)',
      'rgba(248, 85, 110, 0.3)',
      'rgba(240, 50, 180, 1)',
    ],
    spotsAt: [
      0, 0.08, 0.17, 0.24, 0.3, 0.38, 0.45, 0.52, 0.57, 0.62, 0.67, 0.72, 0.79,
      0.86, 0.93, 1,
    ],
    window: [
      'rgba(0, 0, 0, 0)',
      'rgba(0, 0, 0, 0)',
      'rgba(0, 0, 0, 0.15)',
      'rgba(0, 0, 0, 0.5)',
      'rgba(0, 0, 0, 1)',
      'rgba(0, 0, 0, 1)',
      'rgba(0, 0, 0, 0.5)',
      'rgba(0, 0, 0, 0.15)',
      'rgba(0, 0, 0, 0)',
      'rgba(0, 0, 0, 0)',
    ],
    windowAt: [0, 0.38, 0.46, 0.53, 0.58, 0.74, 0.8, 0.87, 0.93, 1],
    lineWidth: 1.5,
    lineOpacity: 0.9,
    glowReach: 6,
    glowBlur: 5,
    glowOpacity: 0.45,
  };
  const TURN = 1.96;
  const FADE_IN = 0.6;
  const FADE_OUT = 0.16;
  // The phone's fades (SignGuardBorderBeam.native EASE).
  const ease = globalThis.cubicBezier(0.25, 0.1, 0.25, 1);
  const clamp = (v) => Math.min(Math.max(v, 0), 1);

  function capsule(width, height, inset) {
    const radius = height / 2 - inset;
    const left = inset + radius;
    const right = width - inset - radius;
    const path = new Path2D();
    path.moveTo(left, inset);
    path.lineTo(right, inset);
    path.arc(right, height / 2, radius, -Math.PI / 2, Math.PI / 2);
    path.lineTo(left, height - inset);
    path.arc(left, height / 2, radius, Math.PI / 2, (Math.PI * 3) / 2);
    path.closePath();
    return path;
  }

  function fillSweep(context, width, height, scale, angle, colors, positions) {
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.translate(width / 2, height / 2);
    context.scale(width / height, 1);
    const sweep = context.createConicGradient(angle, 0, 0);
    colors.forEach((color, i) => sweep.addColorStop(positions[i], color));
    context.fillStyle = sweep;
    context.fillRect(-height / 2, -height / 2, height, height);
  }

  function drawLayer(context, width, height, scale, angle, isGlow) {
    context.globalCompositeOperation = 'source-over';
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, context.canvas.width, context.canvas.height);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    const outline = capsule(width, height, LOOK.lineWidth / 2);
    context.save();
    context.clip(capsule(width, height, 0));
    context.strokeStyle = 'rgb(255, 255, 255)';
    if (isGlow) {
      // The phone's blur is a sigma, as CSS blur() is.
      context.filter = `blur(${LOOK.glowBlur * scale}px)`;
      context.lineWidth = LOOK.glowReach * 2;
    } else {
      context.lineWidth = LOOK.lineWidth;
    }
    context.stroke(outline);
    context.filter = 'none';
    context.restore();
    context.globalCompositeOperation = 'source-in';
    fillSweep(
      context,
      width,
      height,
      scale,
      0,
      isGlow ? LOOK.spots : LOOK.rainbow,
      isGlow ? LOOK.spotsAt : LOOK.rainbowAt,
    );
    context.globalCompositeOperation = 'destination-in';
    fillSweep(context, width, height, scale, angle, LOOK.window, LOOK.windowAt);
    context.globalCompositeOperation = 'source-over';
    context.setTransform(1, 0, 0, 1, 0, 0);
  }

  // A beam on `canvas` (sized in output px) around a button `width` x
  // `height` pt drawn at `scale` px/pt; on from `on`, off from `off` (s).
  globalThis.createSignGuardBeam = function createSignGuardBeam({
    canvas,
    width,
    height,
    scale,
    on,
    off,
  }) {
    const context = canvas.getContext('2d');
    const layers = [0, 1].map(() => {
      const layer = document.createElement('canvas');
      layer.width = canvas.width;
      layer.height = canvas.height;
      return layer.getContext('2d');
    });
    return function draw(time) {
      const fade =
        time < off
          ? ease(clamp((time - on) / FADE_IN))
          : ease(clamp((off - on) / FADE_IN)) *
            (1 - ease(clamp((time - off) / FADE_OUT)));
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      if (time < on || fade <= 0.001) return;
      const angle = (((time - on) % TURN) / TURN) * Math.PI * 2;
      layers.forEach((layer, i) => {
        const isGlow = i === 0;
        drawLayer(layer, width, height, scale, angle, isGlow);
        context.globalAlpha =
          fade * (isGlow ? LOOK.glowOpacity : LOOK.lineOpacity);
        context.drawImage(layer.canvas, 0, 0);
      });
      context.globalAlpha = 1;
    };
  };
})();
