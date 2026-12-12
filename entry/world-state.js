const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)");
export const state = { scan: false, feed: "main" };
export const motionReduced = () => prefersReduced.matches;

export function set(key, value) {
  state[key] = value;
  document.dispatchEvent(new CustomEvent("experience-change", { detail: { key, value } }));
}

export function go(action, value) {
  document.dispatchEvent(new CustomEvent("portfolio-action", { detail: { action, value } }));
}

prefersReduced.addEventListener("change", () => set("motion", prefersReduced.matches));
