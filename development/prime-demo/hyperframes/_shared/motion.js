// Motion every Prime benefit video draws from: the product's own curves and
// timings, never values made up for the video. Each helper takes the time t
// (s) and returns what the frame shows, so a composition is a function of t.
(function () {
  // cubic-bezier(x1, y1, x2, y2) solved per frame.
  const cubicBezier = (x1, y1, x2, y2) => {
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

  const CURVES = {
    // The strong ease-out (cubic-bezier(0.23, 1, 0.32, 1)), for anything that enters.
    easeOut: cubicBezier(0.23, 1, 0.32, 1),
    // iOS drawer / navigation push; SignGuardPush's PUSH_EASE is the same.
    drawer: cubicBezier(0.32, 0.72, 0, 1),
    // The demo's floating confirm sheet (ConfirmSheet.tsx SHEET_EASING).
    demoSheet: cubicBezier(0.2, 0.9, 0.3, 1),
    // signGuardCard.ts SIGN_GUARD_GROW.
    signGuardGrow: cubicBezier(0.4, 0.1, 0.1, 1),
    // SignGuardPush.tsx: what comes in, and the two pages crossing back.
    fadeIn: cubicBezier(0.25, 0.46, 0.45, 0.94),
    cross: cubicBezier(0.45, 0, 0.55, 1),
    // Reanimated Easing.out(Easing.quad).
    outQuad: (x) => 1 - (1 - x) * (1 - x),
  };

  // Progress of [start, start + duration] at t, eased.
  const seg = (t, start, duration, ease = (x) => x) =>
    ease(Math.min(Math.max((t - start) / duration, 0), 1));

  // The demo's floating confirm sheet (ConfirmSheet.tsx): it comes up from
  // under the 517 pt window in 420 ms with the dim (20 % black), and eases to
  // a new height in 300 ms, its bottom edge fixed.
  const demoSheet = {
    windowHeight: 517,
    bottom: 509,
    dim: 0.2,
    shown: (t, start) => seg(t, start, 0.42, CURVES.demoSheet),
    // The sheet's top while it goes `from` -> `to` (pt) from `start`.
    resize: (t, start, from, to) =>
      from + (to - from) * seg(t, start, 0.3, CURVES.demoSheet),
  };

  // SignGuard's card growing out of the checking button
  // (SignGuardCardParts.native, signGuardCard.ts): the surface goes from the
  // button's rect to the card's in 280 ms, the button's grey thins out in it
  // in 210 ms, the logo leaves 6 pt up in 120 ms, and what the card says comes
  // up 6 pt once the card has reached it (175 + 140 ms). `scale` is the
  // sheet's; shifts are in pt at that scale.
  const signGuardCard = (t, start, button, card, scale) => {
    const grown = seg(t, start, 0.28, CURVES.signGuardGrow);
    const bottom =
      button[1] +
      button[3] +
      (card[1] + card[3] - button[1] - button[3]) * grown;
    const height = button[3] + (card[3] - button[3]) * grown;
    const left = button[0] + (card[0] - button[0]) * grown;
    const right =
      button[0] +
      button[2] +
      (card[0] + card[2] - button[0] - button[2]) * grown;
    const logoGone = seg(t, start, 0.12, CURVES.easeOut);
    const said = seg(t, start + 0.175, 0.14, CURVES.outQuad);
    return {
      isGrowing: t >= start,
      surface: { left, top: bottom - height, width: right - left, height },
      skin: 1 - seg(t, start, 0.21, CURVES.outQuad),
      logo: { opacity: 1 - logoGone, shift: -6 * scale * logoGone },
      said: { opacity: said, shift: 6 * scale * (1 - said) },
      // The header's site line gains its mark (a 0.3 s spring, no bounce).
      header: seg(t, start, 0.3, CURVES.easeOut),
    };
  };

  // A page pushed over the request in the same sheet, and back
  // (SignGuardPush.tsx): in, it rises 16 pt as it fades in (140 ms) and the
  // request fades where it stands (100 ms); back, it sinks 8 pt and the two
  // cross in 140 ms. Shifts are in pt at the sheet's `scale`.
  const signGuardPush = (t, push, back, scale) => {
    if (t >= back) {
      return {
        request: seg(t, back, 0.14, CURVES.cross),
        details: 1 - seg(t, back, 0.14, CURVES.cross),
        detailsShift: 8 * scale * seg(t, back, 0.2, CURVES.drawer),
      };
    }
    return {
      request: 1 - seg(t, push, 0.1),
      details: seg(t, push, 0.14, CURVES.fadeIn),
      detailsShift: 16 * scale * (1 - seg(t, push, 0.27, CURVES.drawer)),
    };
  };

  // iOS navigation push: the new page slides in from the right in 500 ms on
  // the drawer curve, the page under it moves 30 % left and dims to 6 %.
  const navPush = { duration: 0.5, parallax: -30, dim: 0.06 };

  // A sheet closing over another one, as UIKit does it (tracked frame by frame
  // on the iOS 27.2 simulator): a critically damped spring. The one behind
  // comes forward from 0.9186 of its size, 10 pt above the top one's edge,
  // and loses its dim.
  const sheetDismiss = {
    behindScale: 361 / 393,
    behindDim: 31 / 255,
    gone: (t, start) => {
      const x = Math.max(t - start, 0) * 18.4;
      return 1 - (1 + x) * Math.exp(-x);
    },
  };

  // Tamagui's native `quick` spring as it plays on iOS (tracked the same way):
  // an accordion's heights, its chevrons and a row's opacity.
  const quick = (t, start) => 1 - Math.exp(-Math.max(t - start, 0) * 25);

  globalThis.cubicBezier = cubicBezier;
  globalThis.PrimeMotion = {
    CURVES,
    seg,
    demoSheet,
    signGuardCard,
    signGuardPush,
    navPush,
    sheetDismiss,
    quick,
  };
})();
