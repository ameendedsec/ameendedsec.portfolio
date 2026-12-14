// These paths are in the two source images' native pixel coordinates. Only
// the background is clipped. The face and hand are always the original PNG.
const PHOTO = new Path2D(`
  M65 808 Q68 691 103 644 Q115 596 230 566
  C224 549 231 541 238 532 Q237 501 260 488 L272 476
  C228 488 253 454 283 445 Q263 391 270 357 L265 330
  Q246 309 263 305 L259 282
  C205 306 206 249 222 215 Q209 187 217 143
  Q219 100 265 89 Q302 79 323 67
  Q337 56 356 62 Q385 42 430 59 Q463 57 477 75
  Q526 78 556 116 Q582 128 581 166 Q596 190 581 238
  Q575 277 563 317 Q587 338 562 368 Q546 407 526 414
  L525 450 L530 476 Q558 480 560 505 L569 552
  Q598 567 644 579 Q729 585 776 635 Q802 645 804 711 L805 807 Z`);
// Frame 15 of the supplied animated WebP, after its loading text disappears.
const HOOD = new Path2D(`
  M69 213 L74 178 Q78 162 118 141 Q98 119 98 82
  Q100 63 151 7 Q181 -5 209 7 Q251 41 258 78 Q260 108 245 133
  Q288 154 303 181 L312 212 Z`);

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a, b, t) => a + (b - a) * t;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function layer(w, h, scale = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  return ctx;
}

function fade(ctx, gradient, stops, width, height) {
  for (const [pos, alpha] of stops) gradient.addColorStop(pos, `rgba(0,0,0,${alpha})`);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
}

function silhouette(image, shape, isHood) {
  const { naturalWidth: w, naturalHeight: h } = image;
  const ctx = layer(w, h);
  ctx.save();
  ctx.clip(shape);
  ctx.drawImage(image, 0, 0);
  if (isHood) {
    // Bring out the dim halftone texture without re-encoding the WebP.
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 3; i++) ctx.drawImage(image, 0, 0);
  }
  ctx.restore();
  if (!isHood) {
    // Feather the background between fine strands. Keep the face opaque.
    const hair = ctx.getImageData(202, 45, 393, 252);
    for (let y = 0; y < hair.height; y++) {
      for (let x = 0; x < hair.width; x++) {
        if (y > 175 && x > 58 && x < 297) continue;
        const k = (y * hair.width + x) * 4;
        hair.data[k + 3] *= smooth((201 - hair.data[k]) / 120);
      }
    }
    ctx.putImageData(hair, 202, 45);
  }
  fade(ctx, ctx.createLinearGradient(0, 0, w, 0),
    isHood ? [[0.19, 0], [0.31, 1], [0.68, 1], [0.84, 0]]
           : [[0.08, 0], [0.23, 1], [0.81, 1], [1, 0]], w, h);
  if (isHood) fade(ctx, ctx.createLinearGradient(0, 0, 0, h), [[0, 0], [0.028, 1]], w, h);
  return ctx.canvas;
}

// Cache the contours and cutouts separately so the background can move
// while the portrait waits between reveals.
function makeScenes(host, photo, hood, contours) {
  const w = host.clientWidth, h = host.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const css = getComputedStyle(host);
  const color = (key) => css.getPropertyValue("--" + key).trim();
  const accent = color("accent"), ink = color("ink"), bg = color("bg");
  const size = Math.min(w * 0.9, h * 1.11);
  // Reserve the left 40% for the name even on a very narrow phone.
  const cx = Math.max(w * 0.675, w * 0.4 + size * 0.42);
  const y = (h - size) * 0.38;
  host.style.setProperty("--portrait-center", `${cx / w * 100}%`);
  host.style.setProperty("--portrait-halo", `${h * 0.72}px`);
  contours.width = Math.round(w * dpr);
  contours.height = Math.round(h * dpr);
  const rings = contours.getContext("2d");
  if (rings) {
    rings.scale(dpr, dpr);
    rings.lineWidth = 0.7;
    rings.strokeStyle = ink;
    for (let ring = 0; ring < 17; ring++) {
      rings.globalAlpha = ring % 4 === 0 ? 0.19 : 0.095;
      rings.beginPath();
      for (let n = 0; n <= 240; n++) {
        const a = n * Math.PI / 120;
        const r = size * (0.215 + ring * 0.071 + 0.05 * Math.sin(a * 3 + ring * 0.27)
          + 0.021 * Math.cos(a * 6 - 0.2 * ring) + 0.01 * Math.sin(a * 9));
        rings.lineTo(cx + r * Math.cos(a), h * 0.41 + 1.13 * r * Math.sin(a));
      }
      rings.stroke();
    }
  }

  function compose(image, isHood) {
    const ctx = layer(w, h, dpr);
    const scale = size / (isHood ? 220 : 800);
    const left = cx - scale * (isHood ? 190 : 400);
    const top = isHood ? y + 0.118 * size : y;
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(scale, scale);
    ctx.shadowColor = ink;
    ctx.shadowBlur = dpr * 5;
    ctx.globalAlpha = 0.53;
    ctx.drawImage(image, 0, 0);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, 0, 0);
    if (isHood) {
      // A mesh at display resolution keeps the tiny mask legible on HiDPI.
      ctx.clip(HOOD);
      const mesh = layer(8, 8);
      mesh.fillStyle = "#030307";
      mesh.fillRect(0, 0, 8, 8);
      mesh.globalCompositeOperation = "destination-out";
      mesh.beginPath();
      mesh.arc(4, 4, 3.35, 0, 2 * Math.PI);
      mesh.fill();
      ctx.rotate(Math.PI / 4);
      ctx.scale(0.42 / scale, 0.42 / scale);
      ctx.fillStyle = ctx.createPattern(mesh.canvas, "repeat");
      ctx.globalAlpha = 0.37;
      ctx.fillRect(-1500, -1500, 3000, 3000);
    }
    ctx.restore();
    const bottom = ctx.createLinearGradient(0, h * 0.74, 0, h);
    bottom.addColorStop(0, bg + "00");
    bottom.addColorStop(0.78, bg + "98");
    bottom.addColorStop(1, bg);
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 0, w, h);
    return ctx.canvas;
  }

  return { w, h, dpr, cx, size, accent, ink, face: compose(photo, false), mask: compose(hood, true) };
}

// A short-lived noise pattern keeps the perimeter torn into horizontal
// fragments, without flickering over the rest of the image.
function paint(ctx, scene, amount, brush, time) {
  const { w, h, cx, size, face, mask, ink, accent, dpr } = scene;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(amount === 1 ? mask : face, 0, 0, w, h);
  if ((amount === 1 || !amount) && !brush) return;

  let seed = (Math.floor(time / 60) + 1) * 2357;
  const noise = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  const area = new Path2D();
  const edge = [];
  if (amount && amount < 1) {
    const scan = h * (1.2 - amount * 1.4);
    area.moveTo(0, h);
    for (let x = 0; x <= w + 2; x += 2) {
      const y = scan + size * (0.032 * Math.sin(x / 29 + time / 260)
        + 0.017 * Math.sin(x / 9) + 0.046 * (noise() - 0.5));
      area.lineTo(x - 2, y);
      area.lineTo(x, y);
      if (Math.abs(x - cx) < size * 0.44) edge.push([x, y]);
    }
    area.lineTo(w, h);
    area.closePath();
  }
  if (brush) {
    // Two overlapping lenses give fast strokes a tapering trail.
    const { x, y, tx, ty, radius } = brush;
    const tail = radius * 0.77;
    const top = Math.floor(Math.min(y - radius, ty - tail));
    const end = Math.ceil(Math.max(y + radius, ty + tail));
    for (let row = top; row <= end; row++) {
      const a = Math.sqrt(Math.max(0, radius ** 2 - (row - y) ** 2));
      const b = Math.sqrt(Math.max(0, tail ** 2 - (row - ty) ** 2));
      if (!a && !b) continue;
      const left = Math.min(a ? x - a : Infinity, b ? tx - b : Infinity);
      const right = Math.max(a ? x + a : -Infinity, b ? tx + b : -Infinity);
      const jitter = (noise() - 0.5) * Math.min(24, radius * 0.4);
      const start = left + jitter;
      const width = right - left + (noise() - 0.5) * radius * 0.21;
      area.rect(start, row, width, 1);
      edge.push([start, row], [start + width, row]);
    }
  }
  ctx.save();
  ctx.clip(area);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(amount === 1 ? face : mask, 0, 0, w, h);
  ctx.restore();
  for (const [x, y] of edge) {
    if (y < 0 || y > h) continue;
    const shift = (noise() - 0.5) * 36;
    if (noise() < 0.25) {
      const length = 5 + noise() * 30;
      const height = noise() < 0.8 ? 1 : 3;
      const sx = x - length / 2;
      ctx.globalAlpha = 0.78;
      ctx.drawImage(noise() > 0.5 ? face : mask,
        sx * dpr, y * dpr, length * dpr, height * dpr, sx + shift, y, length, height);
    }
    ctx.fillStyle = noise() > 0.36 ? accent : ink;
    ctx.globalAlpha = 0.24 + noise() * 0.72;
    ctx.fillRect(x + shift * 0.36, y, (noise() ** 7) * 17 + 1, noise() < 0.12 ? 2 : 1);
    ctx.fillRect(x + shift * 1.6, y + noise() * 9 - 4, 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function createPortrait(host, name) {
  host.classList.add("portrait");
  host.innerHTML = `
    <button type="button" class="portrait-reveal">
      <img class="portrait-source" src="assets/rahil.webp" alt="">
      <canvas class="portrait-contours" aria-hidden="true"></canvas>
      <canvas class="portrait-image" aria-hidden="true"></canvas>
      <span class="portrait-print" aria-hidden="true"></span>
      <span class="portrait-trace" aria-hidden="true"><span>PHOTO / SOURCE</span></span>
      <span class="portrait-type">
        <strong class="portrait-name"></strong>
        <span class="portrait-caption">Cybersec / Bengaluru</span>
      </span>
      <span class="portrait-hint">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
          <path d="M2 2l12 5-5 1.5L7 14z"/>
        </svg>
        <span class="hover-hint">Move to reveal</span>
        <span class="touch-hint">Swipe to reveal</span>
      </span>
    </button>
    <div class="portrait-modes" role="group" aria-label="Portrait treatments" hidden>
      <button type="button" data-mode="photo" aria-pressed="true">Photo</button>
      <button type="button" data-mode="contour" aria-pressed="false">Contour</button>
      <button type="button" data-mode="halftone" aria-pressed="false">Halftone</button>
      <button type="button" data-mode="trace" aria-pressed="false">Trace</button>
    </div>
    <button type="button" class="portrait-play" hidden>
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path class="play" d="M4 2L14 8L4 14Z"/>
        <path class="pause" d="M3 2h3v12H3zM10 2h3v12h-3z"/>
      </svg>
    </button>`;
  const photo = host.querySelector("img");
  const reveal = host.querySelector(".portrait-reveal");
  const control = host.querySelector(".portrait-play");
  const modes = host.querySelector(".portrait-modes");
  const modeButtons = [...modes.querySelectorAll("button")];
  let mode = "photo";
  host.dataset.portraitMode = mode;
  const canvas = host.querySelector(".portrait-image");
  const contours = host.querySelector(".portrait-contours");
  const ctx = canvas.getContext("2d");
  host.querySelector("strong").textContent = name.replace(" ", "\n");
  reveal.setAttribute("aria-label", `${name} — switch between photograph and hooded mask`);
  const hood = new Image();
  hood.src = "assets/hoodie.webp";

  let scene, cutout, hoodie;
  let live = true, visible = false, playing = !reduced.matches;
  let frame = 0, timer = 0, previous = 0;
  let amount = 0, start = 0, target = 0;
  let duration = 0, elapsed = 0, hold = 3000;
  let brush, down, dragged;
  const events = new AbortController();
  const options = { signal: events.signal };

  function resize() {
    if (!live || !cutout || !host.clientWidth || !host.clientHeight) return;
    scene = makeScenes(host, cutout, hoodie, contours);
    canvas.width = scene.face.width;
    canvas.height = scene.face.height;
    ctx.scale(scene.dpr, scene.dpr);
    brush = null;
    paint(ctx, scene, amount, null, performance.now());
    schedule();
  }

  function transition(to, ms) {
    start = amount;
    target = to;
    elapsed = 0;
    duration = Math.abs(target - start) * ms;
    hold = to ? 1250 : 4400;
  }

  function schedule(delay = 0) {
    clearTimeout(timer);
    if (!live || !visible || !scene || document.hidden || frame) return;
    if (delay > 0) timer = setTimeout(() => schedule(), delay);
    else frame = requestAnimationFrame(tick);
  }

  function tick(time) {
    frame = 0;
    const dt = previous ? Math.max(0, time - previous) : 0;
    previous = time;
    if (brush) {
      const age = time - brush.moved;
      const follow = 1 - Math.exp(-dt / 90);
      brush.tx = mix(brush.tx, brush.x, follow);
      brush.ty = mix(brush.ty, brush.y, follow);
      brush.radius = mix(brush.radius, scene.size * 0.195, 1 - Math.exp(-dt / 45));
      brush.radius *= 1 - smooth((age - 550) / 480);
      if (age >= 1030) brush = null;
    }
    if (duration) {
      elapsed += Math.min(64, dt);
      amount = mix(start, target, smooth(elapsed / duration));
      if (elapsed >= duration) duration = 0;
    } else if (playing && !brush) {
      hold -= dt;
      if (hold <= 0) transition(1 - target, target ? 1450 : 1050);
    }
    paint(ctx, scene, amount, brush, time);
    if (duration || brush) schedule();
    else if (playing) schedule(hold);
  }

  function sync() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    frame = previous = 0;
    host.toggleAttribute("data-contours-playing", visible && playing && !document.hidden);
    if (!visible || document.hidden || !scene) {
      brush = null;
      return;
    }
    if (!playing && !duration) paint(ctx, scene, amount, null, performance.now());
    else schedule();
  }

  function setPlayback(on) {
    playing = on;
    control.dataset.playing = String(on);
    control.title = on ? "Pause portrait animation" : "Play portrait animation";
    control.setAttribute("aria-label", control.title);
    brush = null;
    amount = Math.round(amount);
    transition(amount, 0);
    sync();
  }

  function changeMode(next) {
    mode = next;
    host.dataset.portraitMode = mode;
    reveal.setAttribute("aria-disabled", String(mode !== "photo"));
    reveal.setAttribute("aria-label", mode === "photo"
      ? `${name} — switch between photograph and hooded mask`
      : `${name} — ${mode} treatment`);
    for (const button of modeButtons) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    amount = 0;
    setPlayback(mode === "photo" && !reduced.matches);
    control.hidden = mode !== "photo";
  }

  function move(event) {
    if (!scene || !event.isPrimary) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (down && Math.hypot(x - down.x, y - down.y) > 6) dragged = true;
    if (event.pointerType === "touch" && !dragged) return;
    if (mode !== "photo") {
      if (!reduced.matches) {
        host.style.setProperty("--layer-x", `${Math.min(2.5, Math.max(-2.5, (x / rect.width - .5) * 5))}px`);
        host.style.setProperty("--layer-y", `${Math.min(2.5, Math.max(-2.5, (y / rect.height - .5) * 5))}px`);
      }
      return;
    }
    if (reduced.matches && !playing) return;
    if (x < scene.cx - scene.size * 0.57 || x > scene.w || y < 0 || y > scene.h) {
      leave();
      return;
    }
    if (!brush) {
      brush = { tx: x, ty: y, radius: 0 };
      previous = 0;
    }
    if (playing && (target || duration > 280)) transition(0, 280);
    hold = 2850;
    Object.assign(brush, { x, y, moved: performance.now() });
    schedule();
  }

  function leave() {
    host.style.removeProperty("--layer-x");
    host.style.removeProperty("--layer-y");
    if (brush) brush.moved = Math.min(brush.moved, performance.now() - 600);
  }

  function ready() {
    if (!live || !ctx) return;
    cutout = silhouette(photo, PHOTO, false);
    hoodie = hood.naturalWidth ? silhouette(hood, HOOD, true) : cutout;
    resize();
    host.classList.add("is-ready");
    control.hidden = false;
    modes.hidden = false;
    modes.addEventListener("click", (event) => {
      const button = event.target.closest("[data-mode]");
      if (button) changeMode(button.dataset.mode);
    }, options);
    setPlayback(playing);
    hold = 3000;
    reveal.addEventListener("pointerdown", (event) => {
      const rect = canvas.getBoundingClientRect();
      down = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      dragged = false;
    }, options);
    reveal.addEventListener("pointermove", move, options);
    reveal.addEventListener("pointerleave", leave, options);
    reveal.addEventListener("pointercancel", leave, options);
    reveal.addEventListener("pointerup", () => { down = null; }, options);
    reveal.addEventListener("click", (event) => {
      if (mode !== "photo" || (event.detail && dragged)) return;
      brush = null;
      transition(1 - target, 640);
      if (reduced.matches && !playing) {
        duration = 0;
        amount = target;
      }
      sync();
    }, options);
    control.addEventListener("click", () => setPlayback(!playing), options);
    reduced.addEventListener("change", () => {
      amount = 0;
      setPlayback(mode === "photo" && !reduced.matches);
    }, options);
    document.addEventListener("visibilitychange", sync, options);
    sizes.observe(host);
    views.observe(host);
  }

  const sizes = new ResizeObserver(() => {
    if (scene?.w !== host.clientWidth || scene?.h !== host.clientHeight) resize();
  });
  const views = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  Promise.all([photo.decode(), hood.decode().catch(() => null)]).then(ready).catch(() => {
    reveal.disabled = true;
  });

  return {
    recolor: resize,
    destroy() {
      live = false;
      events.abort();
      sizes.disconnect();
      views.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    },
  };
}
