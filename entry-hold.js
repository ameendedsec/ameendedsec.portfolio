// One playhead controls both the button and the scene. Changing direction
// never starts another animation or schedules navigation on a timer.
export function bindHoldEntry(link, { canEnter, render, enter, reduced }) {
  let input = null;
  let progress = 0;
  let previous = 0;
  let frame = 0;
  let complete = false;

  function paint() {
    link.style.setProperty("--progress", progress.toFixed(4));
    render(progress);
  }

  function tick(now) {
    frame = 0;
    if (complete) return;
    if (input && !canEnter()) cancel();
    const dt = Math.max(0, now - previous);
    previous = now;
    const duration = reduced() ? 700 : 2100;
    progress = Math.max(0, Math.min(1, progress + (input ? dt / duration : -dt / 1120)));
    paint();
    if (progress === 1 && input) {
      complete = true;
      delete link.dataset.holding;
      enter();
    } else if (input || progress > 0) {
      frame = requestAnimationFrame(tick);
    } else {
      link.style.removeProperty("--progress");
    }
  }

  function cancel() {
    if (complete || !input) return;
    input = null;
    previous = performance.now();
    delete link.dataset.holding;
  }

  function start(kind, id) {
    if (complete || input || !canEnter()) return;
    input = { kind, id };
    previous = performance.now();
    link.dataset.holding = "";
    if (!frame) frame = requestAnimationFrame(tick);
  }

  link.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    link.focus({ preventScroll: true });
    link.setPointerCapture(event.pointerId);
    start("pointer", event.pointerId);
  });
  link.addEventListener("pointermove", (event) => {
    if (input?.kind !== "pointer" || input.id !== event.pointerId) return;
    const { left, top, right, bottom } = link.getBoundingClientRect();
    if (event.clientX < left - 12 || event.clientX > right + 12 || event.clientY < top - 12 || event.clientY > bottom + 12) cancel();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    link.addEventListener(type, (event) => {
      if (input?.kind === "pointer" && input.id === event.pointerId) cancel();
    });
  }
  link.addEventListener("contextmenu", (event) => event.preventDefault());
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    // A screen reader can activate a link without a corresponding down/up pair.
    if (event.detail === 0) start("assistive");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") cancel();
    if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !canEnter()) return;
    const active = document.activeElement;
    const onEntry = active === link;
    const free = active === document.body || active === document.documentElement;
    if (!(event.key === "Enter" && (onEntry || free)) && !(event.key === " " && onEntry)) return;
    event.preventDefault();
    if (!event.repeat) start("key", event.code);
  });
  document.addEventListener("keyup", (event) => {
    if (input?.kind !== "key" || input.id !== event.code) return;
    event.preventDefault();
    cancel();
  });
  link.addEventListener("blur", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden || complete) return;
    cancel();
    cancelAnimationFrame(frame);
    frame = progress = 0;
    paint();
  });
}
