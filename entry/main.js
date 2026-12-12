import { gsap } from "gsap";
import { isSoundOn, prepareSound, setSound } from "./audio.js";
import { feeds, objects } from "./scene-data.js";
import { motionReduced, set, state } from "./world-state.js";
import { createTransmission, firstVisit, loadImage } from "./transmission.js";

const byId = (id) => document.getElementById(id);
const settings = byId("settings");
const screen = byId("world-screen");
const inspection = byId("inspection");
const profiler = byId("profiler");
const scan = byId("scan-toggle");
const reset = byId("reset-camera");
const feedControls = byId("feed-controls");
const objectControls = byId("object-controls");
let rendererReady = false;
let selected = "";
const feedButtons = new Map();
const objectButtons = new Map();

function button(label, action) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", action);
  return element;
}

for (const feed of feeds) {
  const element = button(feed.label, () => chooseFeed(feed.id));
  element.dataset.feed = feed.id;
  feedButtons.set(feed.id, element);
  feedControls.append(element);
}

function chooseFeed(id) {
  if (!rendererReady || screen.dataset.renderer !== "webgl") return;
  set("feed", id);
  byId("feed-name").textContent = feeds.find((feed) => feed.id === id).label;
  for (const [key, element] of feedButtons) element.setAttribute("aria-pressed", String(id === key));
}

function paintProfile(id, committed = false) {
  if (committed) selected = id;
  const item = objects.find((object) => object.id === id);
  profiler.hidden = !item;
  for (const [key, element] of objectButtons) element.setAttribute("aria-pressed", String(selected === key));
  document.dispatchEvent(new CustomEvent("world-highlight", { detail: selected }));
  if (!item) return;
  byId("profiler-name").textContent = item.name;
  byId("profiler-description").textContent = item.text;
  const actions = byId("profiler-actions");
  actions.replaceChildren();
  if (item.link) {
    const link = document.createElement("a");
    link.textContent = item.link[0] + " ↗";
    link.href = item.link[1];
    actions.append(link);
  }
  if (rendererReady && item.feed) actions.append(button("Switch viewpoint", () => chooseFeed(item.feed)));
}

for (const item of objects) {
  const element = button(item.name, () => paintProfile(item.id, true));
  element.dataset.object = item.id;
  element.setAttribute("aria-pressed", "false");
  objectButtons.set(item.id, element);
  objectControls.append(element);
}
inspection.hidden = false;

document.addEventListener("portfolio-action", ({ detail: { action, value } }) => {
  if (action === "inspect") paintProfile(value, true);
  if (action === "peek") paintProfile(value || selected);
});
byId("profiler-close").addEventListener("click", () => {
  const focus = objectButtons.get(selected);
  paintProfile("", true);
  focus?.focus();
});

function toggleScan() {
  if (!rendererReady || screen.dataset.renderer !== "webgl") return;
  set("scan", !state.scan);
  scan.setAttribute("aria-pressed", String(state.scan));
}
scan.addEventListener("click", toggleScan);
document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "v" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !document.querySelector("dialog[open]")) toggleScan();
});

const intro = createTransmission({
  onCut(animate) {
    chooseFeed("main");
    if (animate && !motionReduced()) {
      gsap.from(".topbar-inner, .landing-copy", {
        y: 10, opacity: 0, stagger: .06, duration: .45, ease: "power2.out", clearProps: "transform,opacity"
      });
    }
  },
  onClose() {
    if (!document.hidden) byId("landing-title").focus({ preventScroll: true });
  }
});

const sound = byId("intro-sound");
sound.checked = isSoundOn();
sound.addEventListener("change", () => setSound(sound.checked));
const showSettings = byId("settings-toggle");
showSettings.hidden = false;
showSettings.addEventListener("click", () => settings.showModal());
byId("replay-intro").addEventListener("click", () => {
  settings.close();
  prepareSound();
  if (!motionReduced()) chooseFeed("portrait");
  intro.show();
});

if (firstVisit()) intro.show();
document.documentElement.classList.remove("intro-pending");

const photograph = loadImage(new URL("./assets/rahil-foreground.webp", import.meta.url)).then((image) => {
  intro.finish("portrait");
  return image;
});
const worldModule = import("./world.js").then((module) => {
  intro.finish("engine");
  return module;
}).catch(() => {
  intro.finish("engine");
  return null;
});
await Promise.all([photograph, worldModule]).then(([photo, world]) => {
  const opening = intro.open && !motionReduced();
  if (world) {
    try { rendererReady = world.startWorld(photo, opening ? "portrait" : "main"); }
    catch { renderFallback(); }
  } else renderFallback();
  if (rendererReady) {
    reset.hidden = false;
    scan.hidden = false;
    byId("world-hint").textContent = "Drag to orbit · Arrow keys to move";
    const initial = opening ? "portrait" : "main";
    state.feed = initial;
    byId("feed-name").textContent = feeds.find((feed) => feed.id === initial).label;
    for (const [id, element] of feedButtons) element.setAttribute("aria-pressed", String(id === initial));
  } else {
    feedControls.hidden = true;
  }
  intro.finish("scene", !rendererReady);
});

function renderFallback() {
  screen.dataset.renderer = "fallback";
  byId("world-canvas").hidden = true;
  const status = byId("world-status");
  status.hidden = false;
  status.textContent = "Static rooftop view. Portfolio links and object profiles are available.";
}
