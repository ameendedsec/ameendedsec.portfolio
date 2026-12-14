const progressKey = "ameendedsec.lab-progress";
const legacyProgressKey = "ameen-os:lab-progress";
const cases = ["route-trace", "web-response", "chainshield-demo"];

export function createSystemState() {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new EventTarget();
  let completed = [];
  try {
    const stored = JSON.parse(localStorage.getItem(progressKey) ?? localStorage.getItem(legacyProgressKey));
    if (Array.isArray(stored)) completed = cases.filter((id) => stored.includes(id));
  } catch {}
  let state = {
    capabilities: { transitions: typeof document.startViewTransition === "function" },
    mode: "editor",
    reducedMotion: motion.matches,
    entities: { worm: "idle", eye: "idle", ghost: "idle" },
    completed,
    discovered: completed.length === cases.length ? ["why-security"] : [],
  };

  function set(update) {
    state = { ...state, ...update };
    events.dispatchEvent(new CustomEvent("change", { detail: state }));
  }
  motion.addEventListener("change", () => set({ reducedMotion: motion.matches }));

  return {
    get current() { return state; },
    subscribe(listener, options) {
      events.addEventListener("change", ({ detail }) => listener(detail), options);
    },
    mode(mode) { if (state.mode !== mode) set({ mode }); },
    entity(name, value) {
      if (state.entities[name] !== value) set({ entities: { ...state.entities, [name]: value } });
    },
    complete(id) {
      if (!cases.includes(id) || state.completed.includes(id)) return;
      completed = [...state.completed, id];
      set({ completed, discovered: completed.length === cases.length ? ["why-security"] : [] });
      try { localStorage.setItem(progressKey, JSON.stringify(completed)); } catch {}
    },
  };
}
