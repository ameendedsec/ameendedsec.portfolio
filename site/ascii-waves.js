const GLYPHS = " .:-=+*#";
const FRAME_MS = 1000 / 30;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const mix = (a, b, fraction) => a + (b - a) * fraction;

export function createAsciiWaves(canvas, theme) {
  const ctx = canvas?.getContext("2d");
  if (!ctx) return null;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const passive = { signal: listeners.signal, passive: true };
  let ink = theme.fg;
  let accent = theme.accent;
  let width = 0;
  let height = 0;
  let cell = 10;
  let row = 13;
  let frame = 0;
  let previous = 0;
  let source = null;
  let target = null;
  let stopped = false;
  let paused = false;

  function draw(now, dt = 0) {
    if (!width || !height) return;
    if (target && now > target.expires) target = null;
    if (source) {
      const follow = 1 - Math.exp(-dt / 105);
      if (target) {
        source.x = mix(source.x, target.x, follow);
        source.y = mix(source.y, target.y, follow);
      }
      source.strength = mix(source.strength, target ? 1 : 0, follow);
      if (!target && source.strength < 0.012) source = null;
    }

    const t = reduced.matches ? 0 : now * 0.001;
    const radius = clamp(width * 0.23, 100, 270);
    const codeWidth = Math.min(width - 32, 1010);
    ctx.clearRect(0, 0, width, height);
    for (let x = cell * 0.5; x < width; x += cell) {
      const u = x / width;
      const phase = u * 8.5;
      const bands = [
        height * (0.26 + 0.115 * Math.sin(phase - t * 0.78) + 0.051 * Math.cos(phase * 1.9 + t * 0.49)),
        height * (0.52 + 0.124 * Math.sin(phase + t * 0.63 + 1.7) + 0.039 * Math.cos(phase * 2.3 - t * 0.45)),
        height * (0.77 + 0.099 * Math.sin(phase - t * 0.52 + 4.2) + 0.039 * Math.sin(phase * 2.1 + t * 0.52)),
      ];
      const edge = clamp((Math.abs(x - width / 2) - codeWidth * 0.42) / Math.max(28, (width - codeWidth) * 0.35), 0, 1);
      const dx = source ? x - source.x : 0;
      const nearX = source && Math.abs(dx) < radius;
      const col = Math.floor(x / cell);
      for (let y = row; y < height; y += row) {
        let local = 0;
        let wake = 0;
        if (nearX) {
          const dy = y - source.y;
          const distance = Math.hypot(dx, dy) / radius;
          const falloff = Math.max(0, 1 - distance);
          local = falloff * falloff * source.strength;
          wake = Math.sin(distance * 12 - t * 3.6) * local * 40 - local * 17;
        }
        const thickness = Math.max(28, height * (0.046 + u * 0.021));
        const band = Math.max(
          1 - Math.abs(y - wake - bands[0]) / thickness,
          1 - Math.abs(y - wake - bands[1]) / thickness,
          1 - Math.abs(y - wake - bands[2]) / thickness,
        );
        const intensity = clamp(band + local * 0.65, 0, 1);
        if (intensity < 0.14) continue;

        const line = Math.round(y / row);
        const detail = 0.79 + 0.19 * Math.sin(col * 3.8 + line * 2.7);
        const glyph = GLYPHS[Math.max(1, Math.round(intensity * detail * (GLYPHS.length - 1)))];
        const peak = 0.55 + 0.45 * Math.sin(phase * 2.4 + line * 0.1 - t);
        const quiet = y < height * 0.63 ? mix(0.22, 1, edge) : mix(0.54, 1, edge);
        const opacity = quiet * (intensity * intensity * (0.1 + peak * 0.27) + local * 0.46);
        if (opacity < .012) continue;
        ctx.fillStyle = local > 0.24 || (intensity > 0.77 && (col + line) % 7 === 0) ? accent : ink;
        ctx.globalAlpha = opacity;
        ctx.fillText(glyph, x, y);
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    if (now - previous >= FRAME_MS - 2) {
      draw(now, Math.min(now - previous, 80));
      previous = now;
    }
    schedule();
  }

  function schedule() {
    if (!frame && !paused && !stopped && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cell = Math.max(width < 640 ? 8 : 10, Math.ceil(Math.sqrt(width * height / 9500)));
    row = Math.ceil(cell * 1.28);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${Math.ceil(cell * 1.05)}px "Plex Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    draw(performance.now());
    schedule();
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = previous = 0;
    target = source = null;
    if (!document.hidden) draw(performance.now());
    schedule();
  }

  function track(event) {
    if (reduced.matches || !event.isPrimary) return;
    const x = event.clientX;
    const y = event.clientY;
    target = { x, y, expires: event.pointerType === "touch" ? performance.now() + 1250 : Infinity };
    source ??= { x, y, strength: 0 };
    schedule();
  }

  window.addEventListener("pointermove", track, passive);
  window.addEventListener("pointerdown", track, passive);
  document.documentElement.addEventListener("pointerleave", () => { target = null; }, passive);
  window.addEventListener("blur", () => { target = null; }, passive);
  document.addEventListener("visibilitychange", reset, passive);
  reduced.addEventListener("change", reset, passive);
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  resize();

  return {
    setTheme(next) {
      ink = next.fg;
      accent = next.accent;
      draw(performance.now());
    },
    pause() {
      paused = true;
      cancelAnimationFrame(frame);
      frame = 0;
    },
    resume() {
      paused = false;
      schedule();
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      listeners.abort();
    },
  };
}
