// cspell:words gsap
// Layout helpers and the timeline every Prime benefit video mounts. Points
// (pt) are the 393 x 852 screen's; the screen is 816 px wide in the 1920 x
// 1200 frame, its top-left at SCREEN.
(function () {
  const K = 816 / 393;
  const SCREEN = [552, 168];
  const px = (pt) => Math.round(pt * K);

  // A sprite shows its still's own pixels at [x, y, w, h] (pt), in place,
  // snapped to whole output pixels.
  const place = (el, [x, y, w, h], radius = 0) => {
    const left = px(x);
    const top = px(y);
    Object.assign(el.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${px(x + w) - left}px`,
      height: `${px(y + h) - top}px`,
      borderRadius: `${px(radius)}px`,
    });
    el.style.setProperty('--still-left', `${-left}px`);
    el.style.setProperty('--still-top', `${-top}px`);
  };
  // A flat fill over [x, y, w, h], hidden until the timeline shows it.
  const fill = (el, rect, color, radius) => {
    place(el, rect, radius);
    Object.assign(el.style, { background: color, opacity: 0 });
  };
  const centerOf = ([x, y, w, h]) => [x + w / 2, y + h / 2];

  // Every [data-still] element shows assets/<name>.png. An <img> that decodes
  // in step with painting: a CSS background decodes on its own time, and a
  // layer repainted mid-transition (scaled, rotated) then comes out blank in
  // a frame now and then.
  const loadStills = () => {
    document.querySelectorAll('[data-still]').forEach((el) => {
      const img = document.createElement('img');
      img.className = 'still';
      img.decoding = 'sync';
      img.alt = '';
      img.src = `assets/${el.dataset.still}.png`;
      el.prepend(img);
    });
  };

  // The paused timeline HyperFrames seeks, with a clock from 0 to `end` that
  // calls onFrame(t) on every frame. Animations can be added to the timeline
  // passed in. The page registers what this returns itself
  // (window.__timelines.main = ...), where HyperFrames' lint looks for it.
  const mount = ({
    end,
    onFrame,
    timeline = gsap.timeline({ paused: true }),
  }) => {
    const clock = { t: 0 };
    timeline.to(
      clock,
      { t: end, duration: end, ease: 'none', onUpdate: () => onFrame(clock.t) },
      0,
    );
    onFrame(0);
    timeline.seek(0);
    return timeline;
  };

  globalThis.PrimeStage = {
    K,
    SCREEN,
    px,
    place,
    fill,
    centerOf,
    loadStills,
    mount,
  };
})();
