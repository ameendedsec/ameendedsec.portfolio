import { archive, feeds, interests, objects, profile, projects } from "./content.js";
import { go, motionReduced, set, sound, state } from "./state.js";

const byId = (id) => document.getElementById(id);
const sceneSection = byId("underground");
const scanToggle = byId("scan-toggle");
const modeToggle = byId("mode-toggle");
const phone = byId("phone");
const phoneContent = byId("phone-content");
const palette = byId("palette");
const objectControls = byId("object-controls");
const feedControls = byId("feed-controls");
const profiler = byId("profiler");
const sections = {
  world: "underground", profile: "about", home: "home", cube: "cube-navigator",
  projects: "projects", archive: "archive", contact: "contact", terminal: "lab",
  network: "network", puzzles: "puzzles"
};
const immersiveSections = new Set(["world", "network", "puzzles", "cube"]);
const objectButtons = new Map();
let activeObject = "";
let openApp = "home";

function updateMode() {
  const professional = state.mode === "professional";
  document.body.dataset.mode = state.mode;
  byId("mode-label").textContent = professional ? "Professional" : "Immersive";
  modeToggle.setAttribute("aria-label", professional ? "Switch to immersive mode" : "Switch to professional mode");
  const select = byId("mode-select");
  if (select) select.value = state.mode;
  matchMotion();
}

function matchMotion() {
  document.documentElement.classList.toggle("reduce-motion", motionReduced());
}

function updateScan() {
  document.body.classList.toggle("scan-on", state.scan);
  scanToggle.setAttribute("aria-pressed", String(state.scan));
  byId("scan-label").textContent = state.scan ? "Exit NetHack" : "NetHack";
  const phoneScan = byId("phone-scan");
  if (phoneScan) {
    phoneScan.textContent = state.scan ? "Disable NetHack" : "Enable NetHack";
    phoneScan.setAttribute("aria-pressed", String(state.scan));
  }
}

function selectMode() {
  set("mode", state.mode === "immersive" ? "professional" : "immersive");
  sound();
}

function jump(action, focus = true) {
  if (!sections[action]) return;
  if (immersiveSections.has(action) && state.mode !== "immersive") set("mode", "immersive");
  const section = byId(sections[action]);
  if (location.hash !== `#${section.id}`) history.pushState(null, "", `#${section.id}`);
  section.scrollIntoView({ block: "start", behavior: motionReduced() ? "instant" : "smooth" });
  if (!focus) return;
  const destination = action === "terminal" ? byId("terminal-input") : section.querySelector("h2, h3") || section;
  if (!destination.matches("input, button, a, canvas")) destination.tabIndex = -1;
  destination.focus({ preventScroll: true });
}

function toggleScan() {
  if (!state.scan && state.mode !== "immersive") set("mode", "immersive");
  set("scan", !state.scan);
  sound("scan");
}

function updateFeed() {
  const active = feeds.find(({ id }) => id === state.feed) ?? feeds[0];
  byId("feed-name").textContent = active.label;
  for (const element of document.querySelectorAll("[data-feed]")) {
    element.setAttribute("aria-pressed", String(element.dataset.feed === active.id));
  }
}

function chooseFeed(id, navigate) {
  if (!feeds.some((feed) => feed.id === id)) return;
  if (state.mode !== "immersive") set("mode", "immersive");
  if (state.feed === id) byId("reset-camera").click();
  else set("feed", id);
  sound("camera");
  if (navigate) jump("world", false);
}

function createFeedButtons(container, navigate) {
  for (const { id, label } of feeds) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.feed = id;
    button.textContent = label;
    button.addEventListener("click", () => {
      if (phone.open && navigate) phone.close();
      chooseFeed(id, navigate);
    });
    container.append(button);
  }
  updateFeed();
}

function paintProfiler(id, focus = false) {
  const record = objects.find((object) => object.id === id);
  profiler.hidden = !record;
  for (const [objectId, button] of objectButtons) button.setAttribute("aria-pressed", String(objectId === activeObject));
  document.dispatchEvent(new CustomEvent("world-highlight", { detail: activeObject }));
  if (!record) return;
  byId("profiler-type").textContent = record.category;
  byId("profiler-name").textContent = record.name;
  byId("profiler-description").textContent = record.description;
  const controls = byId("profiler-actions");
  controls.replaceChildren(...record.actions.map(actionControl));
  if (focus) controls.firstElementChild?.focus({ preventScroll: true });
}

function actionControl([label, action, value]) {
  if (action === "external") {
    const link = document.createElement("a");
    link.href = value;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    return link;
  }
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.go = action;
  if (value) button.dataset.value = value;
  return button;
}

for (const { id, short } of objects) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.object = id;
  button.textContent = short;
  button.setAttribute("aria-controls", "profiler");
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("focus", () => paintProfiler(id));
  button.addEventListener("click", () => go("inspect", id));
  objectButtons.set(id, button);
  objectControls.append(button);
}

createFeedButtons(feedControls, false);

byId("archive-list").append(...archive.map((record) => {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  const title = document.createElement("strong");
  const org = document.createElement("span");
  const text = document.createElement("p");
  title.textContent = record.label;
  org.textContent = [record.organization, record.date].filter(Boolean).join(" · ");
  text.textContent = record.description;
  summary.append(title, org);
  details.append(summary, text);
  if (record.project) details.append(actionControl(["Read the case study", "dossier", record.project]));
  return details;
}));

const phoneApps = [
  ["profile", "Profile", "⌖"],
  ["operations", "Operations", "◫"],
  ["network", "Network", "⌘"],
  ["nethack", "NetHack", "⊞"],
  ["cameras", "Cameras", "◉"],
  ["terminal", "Terminal", "›_"],
  ["archive", "Archive", "▤"],
  ["settings", "Settings", "⊕"],
  ["contact", "Contact", "↗"]
];

function renderPhone(app = "home", focus = true) {
  const lastApp = openApp;
  openApp = app;
  const home = app === "home";
  byId("phone-back").hidden = home;
  byId("phone-title").textContent = home ? "AMEEN_S / PHONE" : phoneApps.find(([id]) => id === app)[1].toUpperCase();
  phoneContent.classList.toggle("phone-grid", home);
  phoneContent.replaceChildren();
  if (home) {
    for (const [id, label, icon] of phoneApps) {
      const button = document.createElement("button");
      button.className = "phone-app";
      button.type = "button";
      button.dataset.app = id;
      button.innerHTML = `<span aria-hidden="true">${icon}</span>${label}`;
      button.addEventListener("click", () => {
        sound();
        renderPhone(id);
      });
      phoneContent.append(button);
    }
  } else {
    renderApp(app);
  }
  if (focus) {
    const first = home
      ? phoneContent.querySelector(`[data-app="${lastApp}"]`) ?? phoneContent.firstElementChild
      : phoneContent.querySelector("button, select, input, a") ?? byId("phone-back");
    first?.focus();
  }
}

function renderApp(app) {
  const content = {
    profile: `<h3>${profile.name}</h3><p>${profile.program} · ${profile.university}</p><p>${profile.summary}</p>`,
    operations: "<p>Open a technical case study.</p>",
    network: "<p>Explore the connections between cybersecurity interests, hands-on learning, and projects.</p>",
    nethack: '<p>Reveal rooftop objects and their connections.</p><button type="button" id="phone-scan" data-go="scan" aria-pressed="false">Enable NetHack</button>',
    cameras: "<p>Choose a viewpoint in the virtual rooftop.</p>",
    terminal: "<p>Browse commands, switch viewpoints, and explore portfolio content.</p>",
    archive: "<p>Review hackathon milestones, practical learning, and workshops.</p>",
    settings: `
      <label>Perspective<select id="mode-select"><option value="immersive">Immersive</option><option value="professional">Professional</option></select></label>
      <label>Graphics quality<select id="quality-select"><option value="auto">Automatic</option><option value="low">Low</option><option value="high">High</option></select></label>
      <label>Reduce motion<input type="checkbox" id="motion-select"></label>
      <label>Sound<input type="checkbox" id="sound-select"></label>
      <label>Volume<input type="range" id="volume-select" min="0" max="100" step="5"></label>`,
    contact: '<p>Find public profiles or copy the LinkedIn link from the contact section.</p>'
  };
  phoneContent.innerHTML = content[app];
  const actions = {
    profile: [["Open profile", "profile"]],
    operations: Object.entries(projects).map(([id, record]) => [record.name, "dossier", id]),
    network: [["Open network map", "network"], ["Play network bypass", "puzzles"]],
    nethack: [["Go to rooftop", "world"]],
    terminal: [["Open terminal", "terminal"]],
    archive: [["Open archive", "archive"]],
    contact: [["LinkedIn ↗", "external", profile.linkedin], ["GitHub ↗", "external", profile.github], ["Open contact", "contact"]]
  };
  if (actions[app]) phoneContent.append(...actions[app].map(actionControl));
  if (app === "cameras") createFeedButtons(phoneContent, true);
  if (app === "nethack") updateScan();
  if (app === "settings") {
    for (const [id, key] of [["mode-select", "mode"], ["quality-select", "quality"], ["motion-select", "motion"], ["sound-select", "sound"], ["volume-select", "volume"]]) {
      const input = byId(id);
      if (input.type === "checkbox") input.checked = state[key];
      else input.value = key === "volume" ? state.volume * 100 : state[key];
      input.addEventListener(input.type === "range" ? "input" : "change", () => {
        const value = input.type === "checkbox" ? input.checked : key === "volume" ? Number(input.value) / 100 : input.value;
        set(key, value);
        if (key === "sound" && value) sound();
      });
    }
  }
}

function openPhone(app) {
  renderPhone(app || "home", phone.open);
  if (!phone.open) {
    phone.showModal();
    sound();
  }
}

const quickActions = [
  ["Explore rooftop", "world"], ["Toggle NetHack", "scan"], ["Open phone", "phone"],
  ["Switch mode", "mode"], ["Open cameras", "phone", "cameras"], ["Open terminal", "terminal"],
  ["Play network bypass", "puzzles"], ["Open profile", "profile"], ["Selected projects", "projects"], ["Learning archive", "archive"]
];
const filter = byId("palette-filter");
function renderPalette() {
  const query = filter.value.trim().toLowerCase();
  const results = quickActions.filter(([name]) => name.toLowerCase().includes(query));
  byId("palette-list").replaceChildren(...results.map(actionControl));
}
filter.addEventListener("input", renderPalette);
filter.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    byId("palette-list").firstElementChild?.focus();
  }
  if (event.key === "Enter") byId("palette-list").firstElementChild?.click();
});

document.addEventListener("click", (event) => {
  const control = event.target.closest("[data-go]");
  if (!control || (control.tagName === "A" && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))) return;
  event.preventDefault();
  go(control.dataset.go, control.dataset.value);
});

document.addEventListener("portfolio-action", ({ detail: { action, value } }) => {
  if (action === "inspect") {
    activeObject = value;
    paintProfiler(value);
    sound();
    return;
  }
  if (action === "peek") {
    paintProfiler(value || activeObject);
    return;
  }
  if (palette.open) palette.close();
  if (action === "phone") {
    openPhone(value);
    return;
  }
  if (action === "scan") {
    toggleScan();
    return;
  }
  if (phone.open) phone.close();
  if (action === "camera") chooseFeed(value, true);
  else if (action === "mode") selectMode();
  else if (action in sections) {
    jump(action);
    sound();
  }
});

document.addEventListener("experience-change", ({ detail: { key } }) => {
  if (key === "mode") {
    updateMode();
    if (state.mode === "professional" && [...immersiveSections].some((section) => location.hash === `#${sections[section]}`)) {
      jump("projects", false);
    }
  }
  if (key === "motion") matchMotion();
  if (key === "scan") updateScan();
  if (key === "feed") updateFeed();
});

scanToggle.addEventListener("click", toggleScan);
modeToggle.addEventListener("click", selectMode);
byId("phone-toggle").addEventListener("click", () => openPhone());
byId("phone-back").addEventListener("click", () => renderPhone());
byId("profiler-close").addEventListener("click", () => {
  const prior = activeObject;
  activeObject = "";
  objectButtons.get(prior)?.focus({ preventScroll: true });
  paintProfiler("");
});

document.addEventListener("keydown", (event) => {
  const editable = event.target.matches?.("input, textarea, select, [contenteditable]");
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    if (document.querySelector("dialog[open]")) return;
    event.preventDefault();
    filter.value = "";
    renderPalette();
    palette.showModal();
    filter.focus();
  }
  if (event.key === "Escape" && !document.querySelector("dialog[open]") && !profiler.hidden) {
    if (sceneSection.contains(document.activeElement)) byId("profiler-close").click();
  }
  if (!editable && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey &&
      event.key.toLowerCase() === "v" && !document.querySelector("dialog[open]")) toggleScan();
});

const nodeContainer = byId("topology");
const detail = byId("network-detail");
const plot = document.createElement("canvas");
const center = document.createElement("span");
const nodes = [];
let choice = 0;
let drawFrame;
center.className = "network-center";
center.textContent = "AMEEN_S";
plot.setAttribute("aria-hidden", "true");
nodeContainer.append(plot, center);
for (const [index, record] of interests.entries()) {
  const button = document.createElement("button");
  const column = index % 2 === 0 ? 19 : 81;
  const row = [13, 36, 64, 87][Math.floor(index / 2)];
  button.type = "button";
  button.className = "network-node";
  button.style.left = `${column}%`;
  button.style.top = `${row}%`;
  button.textContent = record.title;
  button.addEventListener("click", () => {
    choice = index;
    showInterest();
    sound();
    drawNetwork(true);
  });
  nodes.push({ button, column, row });
  nodeContainer.append(button);
}

function showInterest() {
  const record = interests[choice];
  const heading = document.createElement("h3");
  const body = document.createElement("p");
  heading.textContent = record.title;
  body.textContent = record.description;
  detail.replaceChildren(heading, body, actionControl(record.action));
  nodes.forEach(({ button }, index) => button.setAttribute("aria-pressed", String(index === choice)));
}

function drawNetwork(animate = false) {
  const painter = plot.getContext("2d");
  if (!painter || !nodeContainer.clientWidth) return;
  const { clientWidth: w, clientHeight: h } = nodeContainer;
  const scale = Math.min(devicePixelRatio, 2);
  plot.width = w * scale;
  plot.height = h * scale;
  painter.setTransform(scale, 0, 0, scale, 0, 0);
  cancelAnimationFrame(drawFrame);
  const origin = performance.now();
  function paint(time) {
    const progress = animate && !motionReduced() ? Math.min(1, (time - origin) / 380) : 1;
    painter.clearRect(0, 0, w, h);
    for (const [index, { column, row }] of nodes.entries()) {
      const active = index === choice;
      painter.beginPath();
      painter.strokeStyle = active ? "#ccfa3c" : "#65754c";
      painter.setLineDash(active ? [] : [3, 4]);
      painter.moveTo(w / 2, h / 2);
      painter.lineTo(w * (.5 + (column / 100 - .5) * (active ? progress : 1)),
        h * (.5 + (row / 100 - .5) * (active ? progress : 1)));
      painter.stroke();
    }
    if (progress < 1) drawFrame = requestAnimationFrame(paint);
  }
  drawFrame = requestAnimationFrame(paint);
}

new ResizeObserver(() => drawNetwork()).observe(nodeContainer);
showInterest();
updateMode();
updateScan();

let worldStarted = false;
function launchWorld() {
  if (worldStarted || state.mode !== "immersive") return;
  worldStarted = true;
  import("./world.js").then(({ startWorld }) => startWorld()).catch(() => {
    byId("world-screen").dataset.renderer = "fallback";
    byId("world-status").textContent = "The rooftop could not load. Browse the interactive objects beside the scene.";
  });
}
new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) launchWorld();
}, { rootMargin: "180px" }).observe(sceneSection);

const initial = location.hash.slice(1);
if (["network", "underground", "puzzles", "cube-navigator"].includes(initial)) {
  set("mode", "immersive");
  requestAnimationFrame(() => byId(initial)?.scrollIntoView());
}

const entry = byId("entry");
let seen;
try { seen = localStorage.getItem("underground-intro"); }
catch { seen = false; }
if (!seen && !initial && state.mode === "immersive" && !motionReduced()) {
  entry.hidden = false;
  function finishEntry() {
    entry.hidden = true;
    try { localStorage.setItem("underground-intro", "shown"); }
    catch { /* The current experience remains accessible. */ }
  }
  entry.addEventListener("animationend", finishEntry, { once: true });
  byId("skip-entry").addEventListener("click", finishEntry);
}
