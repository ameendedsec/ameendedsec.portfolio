const HOLD_MS = 700;

export function bindHoldEntry(link, { canEnter, enter }) {
  let input = null;
  let timer;

  function cancel() {
    clearTimeout(timer);
    input = null;
    delete link.dataset.holding;
  }

  function start(kind, id) {
    if (input || !canEnter()) return;
    input = { kind, id };
    link.style.setProperty("--hold-duration", `${HOLD_MS}ms`);
    link.dataset.holding = "";
    timer = setTimeout(() => {
      cancel();
      if (canEnter()) enter();
    }, HOLD_MS);
  }

  link.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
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
    if (event.detail === 0 && canEnter()) enter();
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
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); });
}
