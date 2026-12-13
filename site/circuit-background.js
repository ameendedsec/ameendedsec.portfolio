const PALETTE = ["#f3f2e4", "#000000"];
const TRACK_MS = 2100;
const clamp = (n, min, max) => Math.min(Math.max(n, min), max);
const mix = (a, b, t) => a + (b - a) * t;
const pixel = (value) => String(Math.round(value)).padStart(4, "0");

export function createCircuitBackground(canvas, bounds) {
  const ctx = canvas.getContext("2d");
  const grid = document.createElement("canvas");
  const field = grid.getContext("2d");
  if (!ctx || !field) return { setLightMode() {} };

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let spacing = 16;
  let gutter = 0;
  let lightMode = false;
  let ink = PALETTE[0];
  let anchors = [];
  let pointer = null;
  let tracked = null;
  let frame = 0;
  let previous = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = grid.width = Math.ceil(width * scale);
    canvas.height = grid.height = Math.ceil(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    field.setTransform(scale, 0, 0, scale, 0, 0);

    spacing = width <= 600 ? 14 : 17;
    gutter = Math.max(bounds.getBoundingClientRect().left, spacing * 2);
    anchors = [
      { x: snap(gutter * 0.54), y: snap(height * 0.27) },
      { x: snap(gutter * 0.63), y: snap(height * 0.72) },
      { x: snap(width - gutter * 0.52), y: snap(height * 0.39) },
      { x: snap(width - gutter * 0.65), y: snap(height * 0.78) },
    ];
    drawGrid();
    draw(performance.now());
  }

  function snap(n) {
    return Math.round(n / spacing) * spacing;
  }

  function drawGrid() {
    field.clearRect(0, 0, width, height);
    field.fillStyle = lightMode ? PALETTE[0] : PALETTE[1];
    field.globalAlpha = lightMode ? 0.07 : 0.22;
    field.fillRect(0, 0, width, height);
    field.fillStyle = ink;
    for (let x = spacing; x < width; x += spacing) {
      const edge = clamp(1 - Math.min(x, width - x) / gutter, 0, 1);
      for (let y = spacing; y < height; y += spacing) {
        const major = x % (spacing * 4) === 0 && y % (spacing * 4) === 0;
        field.globalAlpha = (lightMode ? 0.72 : 1) * (0.045 + edge * 0.14 + (major ? 0.075 : 0));
        const size = major ? 1.7 : 1;
        field.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }
    field.globalAlpha = 1;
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
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(grid, 0, 0, width, height);
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineWidth = 1;
    for (const anchor of anchors) {
      box(anchor.x, anchor.y, 9, 7, width > 850 ? 0.32 : 0.18);
      ctx.fillRect(anchor.x - 1, anchor.y - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (!pointer || reduced.matches) return;

    const age = now - pointer.at;
    const alpha = clamp((TRACK_MS - age) / 560, 0, 1);
    if (alpha === 0) {
      pointer = tracked = null;
      return;
    }
    const follow = 1 - Math.exp(-clamp(now - previous, 1, 80) / 75);
    tracked ??= { x: snap(pointer.x), y: snap(pointer.y) };
    tracked.x = mix(tracked.x, snap(pointer.x), follow);
    tracked.y = mix(tracked.y, snap(pointer.y), follow);

    const nearest = anchors.reduce((best, a) =>
      Math.hypot(a.x - tracked.x, a.y - tracked.y) < Math.hypot(best.x - tracked.x, best.y - tracked.y) ? a : best);
    const second = anchors.find((a) => a !== nearest && (a.x < width / 2) === (nearest.x < width / 2));
    const wide = width >= 900;
    const onSide = tracked.x < gutter || tracked.x > width - gutter;

    ray(tracked, nearest, alpha * (wide ? 0.30 : 0.17), now);
    if (wide && second) ray(tracked, second, alpha * 0.15, now);
    ctx.fillStyle = ink;
    ctx.globalAlpha = alpha * 0.36;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        ctx.fillRect(snap(tracked.x) + dx * spacing - 1, snap(tracked.y) + dy * spacing - 1, 2, 2);
      }
    }
    box(tracked.x + 0.5, tracked.y + 0.5, 20, 14, alpha * (onSide ? 0.78 : 0.32));
    readout(nearest, pointer, alpha * (wide ? 0.82 : 0.64));
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    draw(now);
    previous = now;
    if (pointer && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function track(event) {
    if (reduced.matches || !event.isPrimary) return;
    if (event.type === "pointermove" && event.pointerType === "touch") return;
    pointer = { x: event.clientX, y: event.clientY, at: performance.now() };
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    pointer = tracked = null;
    if (!document.hidden) draw(performance.now());
  }

  window.addEventListener("pointermove", track, { passive: true });
  window.addEventListener("pointerdown", track, { passive: true });
  document.addEventListener("visibilitychange", reset);
  reduced.addEventListener("change", reset);
  new ResizeObserver(resize).observe(canvas);
  resize();

  return {
    setLightMode(value) {
      lightMode = value;
      ink = lightMode ? PALETTE[1] : PALETTE[0];
      drawGrid();
      draw(performance.now());
    },
  };
}
