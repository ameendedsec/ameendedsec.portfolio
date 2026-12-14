const PALETTE = ["#f3f2e4", "#000000"];
const TRACK_MS = 2100;
const FRAME_MS = 1000 / 30;
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const mix = (a, b, t) => a + (b - a) * t;
const pixel = (value) => String(Math.round(value)).padStart(4, "0");

export function createCircuitBackground(canvas, bounds, quietArea) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setLightMode() {} };

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let spacing = 16;
  let gutter = 0;
  let lightMode = false;
  let ink = PALETTE[0];
  let anchors = [];
  let dots = [];
  let radiusSquared = 0;
  let pointer = null;
  let tracked = null;
  let dotTarget = null;
  let dotFocus = null;
  let frame = 0;
  let previous = 0;
  let trackingStrength = 1;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1800000 / (width * height)));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    spacing = Math.max(width <= 600 ? 12 : 14, Math.ceil(Math.sqrt(width * height / 6000)));
    gutter = Math.max(bounds.getBoundingClientRect().left, spacing * 2);
    radiusSquared = clamp(width * 0.15, 82, 166) ** 2;
    anchors = [
      { x: snap(gutter * 0.54), y: snap(height * 0.27) },
      { x: snap(gutter * 0.63), y: snap(height * 0.72) },
      { x: snap(width - gutter * 0.52), y: snap(height * 0.39) },
      { x: snap(width - gutter * 0.65), y: snap(height * 0.78) },
    ];
    layoutDots();
    draw(performance.now());
  }

  function snap(n) {
    return Math.round(n / spacing) * spacing;
  }

  function layoutDots() {
    dots = [];
    for (let x = spacing; x < width; x += spacing) {
      const edge = clamp(1 - Math.min(x, width - x) / gutter, 0, 1);
      for (let y = spacing; y < height; y += spacing) {
        const major = x % (spacing * 4) === 0 && y % (spacing * 4) === 0;
        dots.push({
          x, y,
          size: major ? 1.5 : 0.95,
          opacity: 0.048 + edge * 0.135 + (major ? 0.035 : 0),
          phase: x * 0.009 + y * 0.014,
          crossPhase: x * 0.015 - y * 0.006,
        });
      }
    }
  }

  function drawDots(now, elapsed, quiet) {
    const animate = !reduced.matches;
    if (dotTarget && now >= dotTarget.until) dotTarget = null;
    if (dotFocus) {
      const follow = 1 - Math.exp(-elapsed / 85);
      if (dotTarget) {
        dotFocus.x = mix(dotFocus.x, dotTarget.x, follow);
        dotFocus.y = mix(dotFocus.y, dotTarget.y, follow);
      }
      dotFocus.strength = mix(dotFocus.strength, dotTarget ? 1 : 0, follow);
      if (!dotTarget && dotFocus.strength < 0.01) dotFocus = null;
    }

    ctx.fillStyle = ink;
    const tone = lightMode ? 0.75 : 1;
    const time = now * 0.001;
    for (const dot of dots) {
      const inQuietArea = quiet && dot.x >= quiet.left && dot.x <= quiet.right
        && dot.y >= quiet.top && dot.y <= quiet.bottom;
      // The portrait and lab instruments cover this part of the field.
      // Leave a subtle pointer response in the gaps between paragraphs.
      if (inQuietArea && (!dotFocus || (dot.x - dotFocus.x) ** 2 + (dot.y - dotFocus.y) ** 2 > radiusSquared)) continue;
      const wave = animate ? Math.sin(dot.phase - time * 1.85) : 0;
      const cross = animate ? Math.sin(dot.crossPhase + time * 1.17) : 0;
      const crest = Math.max(0, (wave + cross) / 2);
      let dx = 0, dy = 0, lift = 0;
      if (dotFocus) {
        dx = dot.x - dotFocus.x;
        dy = dot.y - dotFocus.y;
        const falloff = Math.max(0, 1 - (dx * dx + dy * dy) / radiusSquared);
        lift = falloff * falloff * dotFocus.strength;
      }
      const emphasis = inQuietArea ? 0.24 * lift : 1;
      lift *= emphasis;
      const size = dot.size + crest * 0.65 + lift * 1.55;
      const x = dot.x + cross * 0.9 + dx * lift * 0.052;
      const y = dot.y - wave * 1.85 + dy * lift * 0.052 - lift * 6.5;
      ctx.globalAlpha = tone * (dot.opacity + crest * crest * 0.12 + lift * 0.31) * emphasis;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function box(x, y, halfWidth, halfHeight, alpha) {
    const left = x - halfWidth;
    const top = y - halfHeight;
    const right = x + halfWidth;
    const bottom = y + halfHeight;
    const arm = Math.min(8, halfHeight);
    ctx.globalAlpha = alpha * 0.28;
    ctx.strokeRect(left, top, halfWidth * 2, halfHeight * 2);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (const [px, py, sx, sy] of [
      [left, top, 1, 1], [right, top, -1, 1],
      [right, bottom, -1, -1], [left, bottom, 1, -1],
    ]) {
      ctx.moveTo(px + sx * arm, py);
      ctx.lineTo(px, py);
      ctx.lineTo(px, py + sy * arm);
    }
    ctx.stroke();
  }

  function ray(from, to, alpha, time) {
    const elbow = {
      x: from.x + Math.sign(to.x - from.x) * Math.min(Math.abs(to.x - from.x) * 0.5, Math.abs(to.y - from.y)),
      y: from.y,
    };
    elbow.y += Math.sign(to.y - from.y) * Math.abs(elbow.x - from.x);

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(elbow.x, elbow.y);
    ctx.lineTo(to.x, elbow.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.globalAlpha = alpha * 1.65;
    ctx.setLineDash([3, 17]);
    ctx.lineDashOffset = -time * 0.026;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function readout(anchor, target, alpha) {
    const text = `X ${pixel(target.x)}  Y ${pixel(target.y)}`;
    ctx.font = '10px "Plex Mono", monospace';
    const labelWidth = ctx.measureText(text).width + 14;
    const x = clamp(anchor.x - labelWidth / 2, 8, width - labelWidth - 8);
    const y = width > 900 ? clamp(anchor.y + 16, 8, height - 28) : 56;
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = lightMode ? PALETTE[0] : PALETTE[1];
    ctx.fillRect(x, y, labelWidth, 19);
    ctx.strokeRect(x + 0.5, y + 0.5, labelWidth - 1, 18);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = ink;
    ctx.fillText(text, x + 7, y + 13);
  }

  function draw(now) {
    if (!width || !height) return;
    const elapsed = clamp(now - previous, 0, 80);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = lightMode ? PALETTE[0] : PALETTE[1];
    ctx.globalAlpha = lightMode ? 0.07 : 0.22;
    ctx.fillRect(0, 0, width, height);
    const quiet = quietArea();
    drawDots(now, elapsed, quiet);
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineWidth = 1;
    if (gutter >= 46) for (const anchor of anchors) {
      box(anchor.x, anchor.y, 9, 7, width > 850 ? 0.32 : 0.18);
      ctx.fillRect(anchor.x - 1, anchor.y - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (!pointer || reduced.matches || width < 700) return;

    const age = now - pointer.at;
    const ageFade = clamp((TRACK_MS - age) / 560, 0, 1);
    if (ageFade === 0) {
      pointer = tracked = null;
      return;
    }
    const inQuietArea = quiet && pointer.x >= quiet.left && pointer.x <= quiet.right
      && pointer.y >= quiet.top && pointer.y <= quiet.bottom;
    const strength = inQuietArea ? 0.12 : 1;
    trackingStrength = mix(trackingStrength, strength, 1 - Math.exp(-elapsed / 85));
    const alpha = ageFade * trackingStrength;
    const follow = 1 - Math.exp(-elapsed / 75);
    tracked ??= { x: snap(pointer.x), y: snap(pointer.y) };
    tracked.x = mix(tracked.x, snap(pointer.x), follow);
    tracked.y = mix(tracked.y, snap(pointer.y), follow);

    const nearest = anchors.reduce((best, a) =>
      Math.hypot(a.x - tracked.x, a.y - tracked.y) < Math.hypot(best.x - tracked.x, best.y - tracked.y) ? a : best);
    const second = anchors.find((a) => a !== nearest && (a.x < width / 2) === (nearest.x < width / 2));
    const wide = width >= 900;
    const onSide = tracked.x < gutter || tracked.x > width - gutter;

    ctx.save();
    if (quiet) {
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.rect(quiet.left, quiet.top, quiet.right - quiet.left, quiet.bottom - quiet.top);
      ctx.clip("evenodd");
    }
    ray(tracked, nearest, alpha * (wide ? 0.30 : 0.17), now);
    if (wide && second) ray(tracked, second, alpha * 0.15, now);
    box(tracked.x + 0.5, tracked.y + 0.5, 20, 14, alpha * (onSide ? 0.78 : 0.32));
    ctx.restore();
    if (wide && gutter >= 114) readout(nearest, pointer, alpha * 0.82);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    const interval = pointer && now - pointer.at < 360 ? 1000 / 60 : FRAME_MS;
    if (now - previous >= interval - 2) {
      draw(now);
      previous = now;
    }
    schedule();
  }

  function schedule() {
    if (!frame && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function track(event) {
    if (reduced.matches || !event.isPrimary) return;
    if (event.type === "pointermove" && event.pointerType === "touch") return;
    const { clientX: x, clientY: y, pointerType } = event;
    const now = performance.now();
    pointer = { x, y, at: now };
    dotTarget = { x, y, until: pointerType === "touch" ? now + 900 : Infinity };
    dotFocus ??= { x, y, strength: 0 };
    schedule();
  }

  function leave() {
    dotTarget = null;
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = tracked = null;
    dotTarget = dotFocus = null;
    trackingStrength = 1;
    previous = 0;
    if (!document.hidden) draw(performance.now());
    schedule();
  }

  window.addEventListener("pointermove", track, { passive: true });
  window.addEventListener("pointerdown", track, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
  document.addEventListener("visibilitychange", reset);
  reduced.addEventListener("change", reset);
  new ResizeObserver(resize).observe(canvas);
  resize();
  schedule();

  return {
    setLightMode(value) {
      lightMode = value;
      ink = lightMode ? PALETTE[1] : PALETTE[0];
      draw(performance.now());
    },
  };
}
