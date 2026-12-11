import { archive, feeds, interests, profile, projects } from "./src/content.js";
import { go, sound, state } from "./src/state.js";
import karnatakaUI from "./assets/karnataka-ui.webp";
import calculatorUI from "./assets/calculator-ui.webp";

const byId = (id) => document.getElementById(id);
const dossier = byId("dossier");
const dossierBody = byId("dossier-body");
const input = byId("terminal-input");
const output = byId("terminal-output");
const notification = byId("status");
let notificationTimer;

function notify(message) {
  clearTimeout(notificationTimer);
  notification.textContent = message;
  notificationTimer = setTimeout(() => { notification.textContent = ""; }, 2800);
}

function openDossier(label, title, content) {
  byId("dossier-label").textContent = label;
  byId("dossier-title").textContent = title;
  dossierBody.innerHTML = content;
  if (!dossier.open) dossier.showModal();
  sound();
}

const layers = [
  ["Interface", "React and TypeScript present a demo shipment and the risk information gathered from the local workflow."],
  ["API", "FastAPI exposes the prototype workflow to the frontend."],
  ["Orchestrator", "A central Python orchestrator coordinates six deterministic responsibility modules."],
  ["Fixtures", "SQLite and JSON fixtures provide local data for the three-shipment demonstration."]
];
function architecture() {
  return `<div class="architecture">
    <div class="architecture-controls" aria-label="Prototype architecture">${layers.map(([label], index) => `<button type="button" data-layer="${index}" aria-pressed="${index === 0}">${label}</button>`).join("")}</div>
    <p class="architecture-detail" aria-live="polite">${layers[0][1]}</p>
  </div>`;
}

function openProfile() {
  openDossier("PUBLIC PROFILE", profile.name, `
    <p><strong>${profile.program}</strong> · ${profile.university} · ${profile.location}</p>
    <p>${profile.summary}</p>
    <a href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">View LinkedIn profile ↗</a>`);
}

function openProject(id) {
  const project = projects[id];
  if (!project) return;
  let body = `<p class="case-status">${project.status} · ${project.stack.join(" / ")}</p><p>${project.summary}</p>`;
  if (id === "chainshield") {
    body += `<h3>Problem</h3><p>${project.context}</p>
      <h3>Prototype workflow</h3><p>${project.workflow}</p>
      <h3>System architecture</h3>${architecture()}
      <h3>My contributions</h3><p>${project.contribution}</p><p>${project.outcome}</p>
      <h3>Next steps</h3><p>${project.next}</p>`;
  } else {
    const screenshot = id === "karnataka" ? karnatakaUI : calculatorUI;
    body += `<h3>How it works</h3><p>${project.workflow}</p>
      <figure class="case-figure"><img src="${screenshot}" alt="${project.name} interface"><figcaption>Interface captured from the project repository.</figcaption></figure>
      <p><a href="${project.repo}" target="_blank" rel="noopener noreferrer">View source on GitHub ↗</a></p>`;
  }
  if (id === "karnataka") {
    body += '<p class="map-credit">Project cover outline adapted from <a href="https://www.geoboundaries.org/" target="_blank" rel="noopener noreferrer">geoBoundaries</a> (<a href="https://creativecommons.org/licenses/by/2.5/in/" target="_blank" rel="noopener noreferrer">CC BY 2.5 IN</a>).</p>';
  }
  openDossier(project.category, project.name, body);
}

document.querySelectorAll("[data-dossier]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.dossier === "profile") openProfile();
    else openProject(button.dataset.dossier);
  });
});

dossierBody.addEventListener("click", (event) => {
  const step = event.target.closest("[data-layer]");
  if (!step) return;
  dossierBody.querySelectorAll("[data-layer]").forEach((button) => button.setAttribute("aria-pressed", String(step === button)));
  dossierBody.querySelector(".architecture-detail").textContent = layers[Number(step.dataset.layer)][1];
});

document.addEventListener("portfolio-action", ({ detail: { action, value } }) => {
  if (action === "dossier") {
    if (value === "profile") openProfile();
    else openProject(value);
  }
  if (action === "note") {
    openDossier("DEVELOPER NOTE", "CUT THE NOISE.", "<p>Every node should lead somewhere. I built this rooftop around the same idea: explore by following a connection, then look closer at what’s on the other side.</p><p>— AMEEN_S</p>");
  }
});

dossier.addEventListener("click", (event) => {
  if (event.target !== dossier) return;
  const bounds = dossier.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dossier.close();
});

byId("copy-profile").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(profile.linkedin);
    notify("LinkedIn profile link copied.");
  } catch {
    openDossier("CONTACT", "LinkedIn", `<p><a href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">${profile.linkedin}</a></p>`);
  }
});

const menu = byId("menu-toggle");
const navigation = byId("navigation");
const navLinks = [...navigation.querySelectorAll("a")];
function setMenu(open) {
  navigation.classList.toggle("is-open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
navLinks.forEach((link) => link.addEventListener("click", () => setMenu(false)));
navigation.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

const trackedSections = navLinks.map((link) => document.querySelector(link.hash));
function updateNavigation() {
  const limit = Math.min(180, innerHeight * .25);
  const atBottom = scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atBottom ? trackedSections.at(-1) : trackedSections.findLast((section) => section.getBoundingClientRect().top <= limit);
  for (const link of navLinks) {
    if (link.hash === `#${current?.id}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

let navigationFrame;
function scheduleNavigationUpdate() {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => {
    navigationFrame = undefined;
    updateNavigation();
  });
}
window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
window.addEventListener("resize", scheduleNavigationUpdate);
document.addEventListener("experience-change", scheduleNavigationUpdate);
updateNavigation();

const commands = new Map([
  ["help", () => "help · whoami · about · education · skills · projects · chainshield · certifications · achievements · github · linkedin · contact · nethack · camera [view] · clear · dedsec · exit"],
  ["whoami", () => `${profile.name} · ${profile.program} · ${profile.university} · ${profile.location}`],
  ["about", () => profile.summary],
  ["education", () => `${profile.program} at ${profile.university}, ${profile.location}.`],
  ["skills", () => interests.map(({ title }) => title).join(" · ")],
  ["projects", () => Object.values(projects).map(({ name }) => name).join(" · ")],
  ["chainshield", () => `${projects.chainshield.summary} ${projects.chainshield.stack.join(" · ")}.`],
  ["certifications", () => "The archive includes Oracle Generative AI learning and workshop participation."],
  ["achievements", () => archive.map(({ label }) => label).join(" · ")],
  ["github", () => makeLink(profile.github)],
  ["linkedin", () => makeLink(profile.linkedin)],
  ["contact", () => [makeLink(profile.linkedin), " · ", makeLink(profile.github)]],
  ["nethack", () => {
    go("scan");
    return state.scan ? "NetHack enabled." : "NetHack disabled.";
  }],
  ["camera", (id) => {
    if (!id) return `Virtual cameras: ${feeds.map((feed) => feed.id).join(" · ")}`;
    const feed = feeds.find((candidate) => candidate.id === id);
    if (!feed) return "Unknown camera. Type camera to list available views.";
    go("camera", id);
    return `Viewing ${feed.label}.`;
  }],
  ["dedsec", () => "Cut the noise. Every node should lead somewhere. — AMEEN_S"],
  ["exit", () => { input.blur(); return "Left the terminal input. Type a command to continue."; }]
]);
const historyItems = [];
let historyIndex = 0;

function makeLink(address) {
  const link = document.createElement("a");
  link.href = address;
  link.textContent = address;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function runCommand(rawCommand) {
  const line = rawCommand.trim().toLowerCase().replace(/\s+/g, " ");
  if (!line) return false;
  historyItems.push(line);
  historyIndex = historyItems.length;
  input.value = "";
  const [command, argument, excess] = line.split(" ");
  if (command === "clear" && !argument) {
    output.replaceChildren();
    return false;
  }
  const row = document.createElement("p");
  const prompt = document.createElement("b");
  prompt.textContent = `❯ ${line}`;
  const execute = commands.get(command);
  let result = "Unknown command. Type help for available commands.";
  if (execute) {
    result = excess || (argument && command !== "camera")
      ? "Unexpected arguments. Type help for command syntax."
      : execute(argument);
  }
  row.append(prompt, document.createElement("br"), ...[result].flat());
  output.append(row);
  output.scrollTop = output.scrollHeight;
  return command === "exit" || (command === "camera" && feeds.some(({ id }) => id === argument));
}

byId("terminal-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!runCommand(input.value)) input.focus({ preventScroll: true });
});
document.querySelectorAll("[data-command]").forEach((button) => {
  button.addEventListener("click", () => {
    runCommand(button.dataset.command);
    input.focus({ preventScroll: true });
  });
});
input.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  const step = event.key === "ArrowUp" ? -1 : 1;
  historyIndex = Math.max(0, Math.min(historyItems.length, historyIndex + step));
  input.value = historyItems[historyIndex] ?? "";
});
byId("year").textContent = new Date().getFullYear();
