import { createArchive } from "./archive.js";
import { createWatch } from "./watch.js";
import { createBar } from "./bar.js";
import { createWheel } from "./wheel.js";
import { createTerminal } from "./terminal.js";
import { createPortrait } from "./portrait.js";
import { createCircuitBackground } from "./circuit-background.js";
import { createTips } from "./tip.js";
import { createLightbox } from "./lightbox.js";
import { createSystemState } from "./system-state.js";
import { collectEvidence, mountCaseFile, mountEvidence } from "./evidence.js";
import { mountEntities, mountNote } from "./entities.js";

document.documentElement.classList.add("editor-initializing");

const $ = (selector) => document.querySelector(selector);
const make = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const key = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");
const fmt = (value) => Math.round(value).toLocaleString("en-US").replace(/,/g, "'");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 700px)");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const editor = $(".editor");
const wheelHost = $(".wheel");
const buffer = $(".buffer");
const winbar = $(".winbar");
const tabline = $(".tabline");
const tabFile = $(".tab-file");
const tabToggle = $(".tab-toggle");
const barHost = $(".bar");
const cmdNode = $(".bar .cmd");

// Both canvases use the same reading column. Its edges only change when
// the layout changes, so drawing never has to synchronously measure text.
let readingArea = null;
const readingBounds = () => readingArea;
new ResizeObserver(() => {
  const { left, top, right, bottom } = buffer.getBoundingClientRect();
  readingArea = { left, top, right: right - parseFloat(getComputedStyle(buffer).paddingRight), bottom };
}).observe(buffer);

const load = (url) =>
  fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
  });
// The production build embeds the small local dataset with the document.
const suppliedData = document.querySelector("#editor-data")?.textContent.trim();
const [content, themeData, stack, months, embeddedSnapshot] = suppliedData?.startsWith("[")
  ? JSON.parse(suppliedData)
  : await Promise.all([
      load("content.json"), load("../themes.json"),
      load("stack.json").catch(() => null), load("months.json").catch(() => null),
    ]);
let snapshot = embeddedSnapshot || null;
const statsReady = snapshot ? Promise.resolve() : load("../github-snapshot.json")
  .then((data) => { snapshot = data; })
  .catch(() => {});
const themes = themeData.themes;
const palettes = new Map(content.palettes.map((theme) => [key(theme.name), theme]));
const contributionDays = () => snapshot?.contributions?.days || [];

const fileLabel = (image, index) => {
  const base = image.source.split("/").pop().split("?")[0];
  if (!/^[0-9a-f-]{24,}(\.[a-z]+)?$/i.test(base)) return base;
  return image.alt && image.alt.length <= 40 ? image.alt : `image ${index + 1}`;
};
const hex = (value) => [1, 3, 5].map((k) => parseInt(value.slice(k, k + 2), 16));
const LINK_SLOTS = [3, 4, 5, 8];
const luminance = (value) => {
  const [r, g, b] = hex(value).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const lab = (value) => {
  const [r, g, b] = hex(value).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const distance = (a, b) => {
  const [p, q] = [lab(a), lab(b)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
const chroma = (value) => Math.hypot(lab(value)[1], lab(value)[2]);
const mix = (a, b, t) => `#${hex(a).map((v, n) => Math.round(v * (1 - t) + hex(b)[n] * t).toString(16).padStart(2, "0")).join("")}`;

const DEFAULT_THEME = "photocopy";
const THEME_KEY = "ameendedsec.scheme";
const WORM_KEY = "ameendedsec.worm";
let currentTheme = DEFAULT_THEME;
let openEntry = null;
let booted = false;
let editorVisible = false;
let cleanup = null;
let typingToken = 0;
let clearTimer = 0;
let command = null;
let watch = null;
let wheel = null;
let hero = null;
let circuit = null;
let typingBar = false;
let typingTerm = false;

function applyTheme(name, remember = false) {
  const theme = palettes.get(key(name));
  if (!theme) return false;
  const fg = theme.fg || theme.kinds.text;
  const vars = {
    "--bg": theme.bg,
    "--ink": fg,
    "--dim": theme.kinds.comment || mix(fg, theme.bg, 0.55),
    "--accent": theme.accent,
    "--line": theme.cursorline || mix(fg, theme.bg, 0.9),
    "--kw": theme.kinds.keyword,
    "--str": theme.kinds.string,
    "--fn": theme.kinds.function,
    "--ty": theme.kinds.type,
    "--num": theme.kinds.number,
    "--chrome": mix(fg, theme.bg, 0.3),
    "--color1": theme.color1,
  };
  (theme.ansi || []).forEach((value, n) => {
    vars[`--color${n}`] = value;
  });
  const links = LINK_SLOTS.map((n) => theme.ansi?.[n]).filter((value) => value && contrast(value, theme.bg) >= 3 && distance(value, fg) >= 15);
  vars["--link"] = theme.link || links.sort((a, b) => chroma(b) - chroma(a))[0] || fg;
  for (const [name, value] of Object.entries(vars)) if (value) document.body.style.setProperty(name, value);
  document.documentElement.style.colorScheme = theme.light ? "light" : "dark";
  circuit?.setLightMode(theme.light);
  currentTheme = key(name);
  hero?.recolor?.();
  watch?.recolor();
  wheel?.recolor();
  bar?.recolor();
  if (remember) {
    try {
      localStorage.setItem(THEME_KEY, currentTheme);
    } catch {}
  }
  return true;
}

const about = (() => {
  const lines = content.about.lines;
  const links = lines.map((line) => line.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)).filter(Boolean).map((m) => ({ name: m[1].toLowerCase(), url: m[2] }));
  const text = lines.filter((line) => line.trim() && !/^#|^\[/.test(line));
  return { name: content.about.repo, bio: text, links };
})();

const system = createSystemState();
const evidence = collectEvidence(content);

const MORE = new Set(content.more || []);
const OMARCHY = new Set();
const projectEntries = content.projects.map((project) => ({ id: project.repo, label: project.repo, kind: "project", data: project, parent: MORE.has(project.repo) ? "more" : OMARCHY.has(project.repo) ? "omarchy" : null }));
const children = projectEntries.filter((entry) => entry.parent);
const childrenOf = (id) => children.filter((entry) => entry.parent === id);
const shipped = themes.filter((theme) => theme.included);
const contactLinks = content.links || about.links.map(({ name, url }) => ({ label: name, url }));
const profileFiles = [
  { id: "achievements", title: "Achievements", data: content.achievements || [] },
  { id: "certifications", title: "Certifications", data: content.certifications || [] },
  { id: "skills", title: "Skills", data: content.skills || [] },
].map((entry) => ({ ...entry, kind: "profile", tile: entry.id, label: `${entry.id}.md` }));
const entries = [
  { id: "about", label: "whoami", kind: "about", tile: "about" },
  ...projectEntries.filter((entry) => !entry.parent),
  { id: "lab", label: "lab/", kind: "system", tile: "lab" },
  { id: "evidence", label: "evidence.md", kind: "system", tile: "evidence" },
  { id: "entities", label: "entities.md", kind: "system", tile: "entities" },
  { id: "work", label: "work/", kind: "work", tile: "work" },
  ...profileFiles,
  { id: "activity", label: "activity/", kind: "activity", tile: "talks" },
  ...(childrenOf("more").length ? [{ id: "more", label: "more/", kind: "more" }] : []),
  ...(stack ? [{ id: "stack", label: "stack/", kind: "stack", tile: "stack" }] : []),
  { id: "themes", label: "themes/", kind: "themes", tile: "themes" },
  { id: "contact", label: "contact.md", kind: "contact", tile: "contact" },
  ...children,
  ...["route-trace", "web-response", "chainshield-demo"].map((id) => ({
    id: `lab-${id}`, caseId: id, label: id, kind: "system", parent: "lab",
  })),
  { id: "help", label: "help.md", kind: "system", parent: "entities" },
  { id: "why-security", label: "notes/why-security.md", kind: "system", parent: "lab", secret: true },
];
const isAvailable = (entry) => !entry.secret || system.current.discovered.includes(entry.id);
const items = entries.filter((entry) => !entry.parent).map((entry) =>
  entry.kind === "project"
    ? { entry, label: entry.label, tile: ["chainshield-ai-2.0", "explore-karnataka"].includes(entry.id) ? entry.id : undefined, src: entry.data.images[0]?.file, pushed: entry.data.pushed }
    : entry.kind === "themes"
      ? { entry, label: entry.label, src: "assets/themes-card.webp" }
      : { entry, label: entry.label, tile: entry.tile },
);

const bar = createBar(barHost);
system.subscribe((state) => {
  bar.setExperience(state.entities);
  if (state.mode === "lab" && openEntry) bar.setView(barView(openEntry));
});

const KEYS = { wide: "↑↓ project · ←→ shot · ↩ enter · : cmd", touch: "swipe the wheel · tap to open", closed: "tap Browse files" };
const paintKeys = () => bar.setKeys(narrow.matches ? (editor.classList.contains("is-tree-open") ? KEYS.touch : KEYS.closed) : matchMedia("(pointer: fine)").matches ? KEYS.wide : KEYS.touch);
paintKeys();

function paintTyping() {
  bar.setTyping(typingBar || typingTerm);
}

const lightbox = createLightbox({ onOpen: () => tips.hide() });
const terminal = createTerminal(buffer, {
  lightbox,
  get watch() {
    return watch;
  },
  onTyping(on) {
    typingTerm = on;
    paintTyping();
  },
});

function clearSoon(ms = 2400) {
  clearTimeout(clearTimer);
  clearTimer = setTimeout(() => {
    if (command === null && !typingBar) cmdNode.textContent = "";
  }, ms);
}

async function typeCmd(text, pace = 11) {
  const token = ++typingToken;
  clearTimeout(clearTimer);
  typingBar = true;
  barHost.classList.add("is-typing");
  paintTyping();
  try {
    if (reduced.matches) cmdNode.textContent = text;
    else {
      cmdNode.textContent = "";
      for (let n = 1; n <= text.length; n++) {
        if (token !== typingToken) return;
        cmdNode.textContent = text.slice(0, n);
        watch?.pressChar(text[n - 1]);
        watch?.traceText(cmdNode);
        await sleep(pace);
      }
    }
    await sleep(160);
    if (token !== typingToken) return;
    watch?.pressKey("Enter", false, true);
  } finally {
    if (token === typingToken) {
      typingBar = false;
      barHost.classList.remove("is-typing");
      paintTyping();
      clearSoon();
    }
  }
}

function say(text) {
  typingToken++;
  typingBar = false;
  barHost.classList.remove("is-typing");
  paintTyping();
  cmdNode.textContent = text;
  clearSoon(text ? 3200 : 0);
}

const GAUGE = 16;

const filledOf = (share, cells) => (share > 0 ? Math.max(1, Math.min(cells, Math.round(share * cells))) : 0);

function gauge(share, used) {
  const cells = room(used);
  const filled = filledOf(share, cells);
  const on = () => {
    const bar = make("span", "t-gauge", "█".repeat(filled));
    bar.dataset.share = share;
    bar.dataset.used = used;
    return bar;
  };
  return [{ node: on }, ["░".repeat(cells - filled), "t-gauge-off"]];
}

function refit() {
  for (const bar of buffer.querySelectorAll(".t-gauge[data-used]")) {
    const off = bar.nextElementSibling;
    const cells = room(Number(bar.dataset.used));
    if (!off || bar.textContent.length + off.textContent.length === cells) continue;
    const filled = filledOf(Number(bar.dataset.share), cells);
    bar.textContent = "█".repeat(filled);
    off.textContent = "░".repeat(cells - filled);
  }
}

const pad = (label) => label.padEnd(9);
const num = (value) => fmt(value ?? 0).padStart(6);
const fact = (label, value, extra = []) => ({ segments: [[pad(label), "t-key"], [num(value), "md-num"], ...extra] });
const month = (iso) => iso?.slice(0, 7) || "—";

function starShare(stars) {
  const total = snapshot?.stars?.total || 0;
  if (!total) return { share: 0, note: "" };
  const share = Math.round((stars / total) * 100);
  return { share: share || (stars ? 0.5 : 0), note: `  ${share || (stars ? "<1" : 0)}% of all stars` };
}

function room(used) {
  const style = getComputedStyle(buffer);
  const cell = parseFloat(style.getPropertyValue("--cell-w")) || 7.2;
  const chars = Math.floor((buffer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 1) / cell) - 3;
  return Math.max(6, Math.min(GAUGE, chars - used));
}

function mountShipmentExample(host) {
  const figure = make("figure", "shipment-example");
  const caption = make("figcaption", "", "Illustrative shipment");
  const chart = make("div", "shipment-trace");
  chart.setAttribute("aria-hidden", "true");
  for (const degrees of [4, 4.2, 4, 4.5, 4.7, 5.2, 6.1, 7.4, 8.3, 9]) {
    const bar = make("i", degrees > 8 ? "above-limit" : "");
    bar.style.height = degrees * 10 + "%";
    chart.append(bar);
  }
  figure.append(caption, make("strong", "", "4 °C → 9 °C"), chart,
    make("p", "", "Temperature alert · Above the example limit of 8 °C. Flag this shipment for review."));
  host.append(figure);
  return () => figure.remove();
}

function projectSpec(project) {
  const { share, note } = starShare(project.stars || 0);
  const out = [
    { segments: [[project.name || project.repo, "md-h md-h1"]] },
    ...(project.description ? [{ segments: [project.description], className: "reading-row" }] : []),
    ...(project.liveUrl ? [{ segments: [["Open live site ↗", "", project.liveUrl], "    ", ["View source", "", project.github]], className: "project-links" }] : []),
    { segments: [" "] },
    ...(project.stars == null || project.liveUrl ? [] : [fact("stars", project.stars, ["  ", ...gauge(share / 100, 17 + note.length), ...(note ? [[note, "t-dim"]] : [])])]),
    ...[["forks", project.forks], ["watch", project.watchers], ["commits", project.commits], ["files", project.files], ...Object.entries(project.counts || {})]
      .filter(([, value]) => value != null && !project.liveUrl)
      .map(([name, value]) => fact(name, value)),
    { segments: [[pad("lang"), "t-key"], [project.language || "—", "md-code"], ...(project.license ? [["  " + project.license, "t-dim"]] : [])] },
    ...(project.created && !project.liveUrl ? [{ segments: [[pad("since"), "t-key"], project.created, ["  pushed ", "t-dim"], project.pushed] }] : []),
  ];
  const url = project.url;
  return {
    cwd: `~/P/${project.repo}`,
    branch: project.branch || "main",
    shots: project.images.map((image, index) => ({ ...image, repo: project.repo, file: image.file, name: image.label || fileLabel(image, index) })),
    blocks: [
      { cmd: `fetch ${project.repo}`, out },
      ...(project.repo === "chainshield-ai-2.0" ? [{ cmd: "cat shipment.example", mount: mountShipmentExample }] : []),
      ...(project.images.length ? [{ cmd: "ls illustrations/", viewer: true }] : []),
      { cmd: "cat case.md", mount: (host) => mountCaseFile(host, project, system) },
      ...(url && !project.liveUrl ? [{ cmd: `open ${url.replace(/^https:\/\//, "")}`, link: { text: url.replace(/^https:\/\//, ""), href: url } }] : []),
    ],
  };
}

function calendarBlock() {
  const days = contributionDays();
  return { cmd: `node calendar.mjs ${snapshot.contributions.from.slice(0, 4)}`, calendar: { days, months: months && months.from === snapshot.contributions.from && months.to === snapshot.contributions.to ? months.months : [], done: `// done · ${new Set(days.map((day) => day.date.slice(0, 7))).size} months · ${fmt(snapshot.contributions.total)} contributions` } };
}

function highlightProfile(line) {
  const segments = [];
  let remaining = line;
  const phrases = content.about.highlights || [];
  while (remaining) {
    const match = phrases.map((phrase) => ({ phrase, at: remaining.indexOf(phrase) }))
      .filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at)[0];
    if (!match) {
      segments.push(remaining);
      break;
    }
    if (match.at > 0) segments.push(remaining.slice(0, match.at));
    segments.push([match.phrase, "profile-highlight"]);
    remaining = remaining.slice(match.at + match.phrase.length);
  }
  return segments;
}

function aboutSpec() {
  return {
    cwd: "~",
    branch: null,
    hero: (host) => createPortrait(host, content.about.lines[0].replace(/^# +/, "")),
    blocks: [
      {
        cmd: "whoami",
        out: [
          ...about.bio.map((line) => ({ segments: highlightProfile(line), className: "t-bio" })),
        ],
      },
      ...(snapshot ? [{
        cmd: `fetch ${about.name}`,
        out: [
          fact("followers", snapshot.followers),
          fact("stars", snapshot.stars.total, [[`  own ${fmt(snapshot.stars.own)} · marketplace ${fmt(snapshot.stars.marketplace)}`, "t-dim"]]),
          fact("repos", snapshot.stars.repositoryCount),
          fact("contribs", snapshot.contributions.total, [[`  ${snapshot.contributions.from} → ${snapshot.contributions.to}`, "t-dim"]]),
        ],
      }] : []),
      { cmd: "ls links/", out: [{ segments: about.links.flatMap((link, k) => [...(k ? ["   "] : []), [link.name, "", link.url]]) }] },
      {
        cmd: "ls profile/",
        out: [
          { segments: [["evidence.md", "", "#evidence"], "    ", ["lab/", "", "#lab"]] },
          { segments: [["contact.md", "", "#contact"]] },
          ...profileFiles.map((entry) => ({ segments: [[entry.label, "", `#${entry.id}`]] })),
        ],
      },
      ...(!stack && contributionDays().length ? [calendarBlock()] : []),
    ],
  };
}

function contactSpec() {
  return {
    cwd: "~",
    branch: null,
    blocks: [{
      cmd: "cat contact.md",
      out: [
        { segments: [["Contact", "md-h md-h1"]] },
        { segments: ["Rahil Ameen S · Bengaluru, India"] },
        { segments: [" "] },
        { segments: ["Want to talk about cybersecurity or a project? Reach out on LinkedIn or find my work on GitHub."] },
        { segments: [" "] },
        ...contactLinks.map(({ label, url }) => ({ segments: [[label, "", url]] })),
      ],
    }],
  };
}

function stackSpec() {
  const unit = (l) => ` repo${l.repos === 1 ? "" : "s"}`;
  const used = Math.max(0, ...stack.languages.map((l) => 3 + Math.max(11, l.name.length) + 4 + unit(l).length));
  const lang = stack.languages.map((l) => ({ segments: [{ icon: l.icon, letter: l.name }, " ", [l.name.padEnd(11), "md-code"], ...gauge(l.repos / stack.repos, used), [String(l.repos).padStart(4), "md-num"], [unit(l), "t-dim"]] }));
  const tools = (list) => ({
    className: "t-tools",
    segments: list.flatMap((tool) => [{ icon: tool.icon, letter: tool.name }, [tool.name], [String(tool.repos ?? ""), "md-num"]]),
  });
  return {
    cwd: "~",
    branch: null,
    blocks: [
      { cmd: "stack --languages", out: lang },
      {
        cmd: "stack --tools",
        out: [tools(stack.tools), { segments: ["counts show how many listed projects use each tool"], className: "t-dim" }],
      },
      ...(stack.ai?.length ? [{ cmd: "stack --ai-tools", out: [tools(stack.ai), { segments: ["listed by the owner"], className: "t-dim" }] }] : []),
      { cmd: "stack --site", out: stack.site.map((tool) => ({ className: "t-site", segments: [{ icon: tool.icon, letter: tool.name }, [tool.name], [tool.via, "t-dim"]] })) },
      ...(contributionDays().length ? [calendarBlock()] : []),
    ],
  };
}


function themesSpec() {
  const out = [{ segments: [[pad("palettes"), "t-key"], [String(themes.length), "md-num"], ["  click one to recolor the editor", "t-dim"]] }];
  return {
    cwd: "~/themes",
    branch: null,
    blocks: [
      { cmd: "fetch themes/", out },
      {
        cmd: "git log --graph themes/",
        mount(host) {
          const archive = createArchive(host, themes, {
            stats: content.themeStats || {},
            thumbs: content.themeThumbs || {},
            current: themes.find((theme) => key(theme.slug) === currentTheme)?.slug,
            viewport: buffer,
            lightbox,
            onPick(theme) {
              if (applyTheme(theme.slug, true)) typeCmd(`:colorscheme ${key(theme.slug)}`);
            },
          });
          return archive.destroy;
        },
      },
    ],
  };
}

function workSpec() {
  const list = content.work || [];
  return {
    cwd: "~/work",
    branch: null,
    blocks: [
      { cmd: "fetch work/", out: [fact("entries", list.length)] },
      {
        cmd: "git log --format='%ad  %s' work/",
        mount(host) {
          const history = make("ol", "work-history");
          for (const item of list) {
            const entry = make("li", "work-entry");
            const details = make("div", "work-details");
            const title = make("h2", "work-title");
            if (item.url) {
              const link = make("a", "md-link", item.title);
              link.href = item.url;
              title.append(link);
            } else title.textContent = item.title;
            details.append(title);
            const source = [item.org, item.where].filter(Boolean).join(" · ");
            if (source) details.append(make("p", "work-source", source));
            if (item.desc) details.append(make("p", "work-description", item.desc));
            entry.append(make("span", "work-date", item.when), details);
            history.append(entry);
          }
          host.append(history);
        },
      },
    ],
  };
}

function activitySpec() {
  const list = content.activity || [];
  const out = list.flatMap((item) => [
    { segments: [[item.name, "profile-highlight"], ["  · " + item.place, "t-dim"]], className: "profile-event" },
    { segments: [["  "], [item.desc]], className: "t-hang" },
  ]);
  return {
    cwd: "~/activity",
    branch: null,
    hero: snapshot ? (host) => {
      let chart;
      import("./blueprint.js").then(({ createBlueprint }) => {
        if (!host.isConnected) return;
        chart = createBlueprint(host, {
          points: snapshot.contributions.total,
          from: snapshot.contributions.from,
          to: snapshot.contributions.to,
          owner: about.name,
        });
      }).catch(() => { host.hidden = true; });
      return { destroy: () => chart?.destroy(), recolor: () => chart?.recolor() };
    } : null,
    blocks: [
      { cmd: "fetch activity/", out: [fact("entries", list.length)] },
      { cmd: "cat activity.log", out },
    ],
  };
}

function profileSpec(entry) {
  const out = entry.data.flatMap((item, index) => {
    const meta = [item.org, item.date].filter(Boolean);
    const titleStyle = entry.id === "achievements" ? "profile-highlight" : "";
    return [
      ...(item.group && item.group !== entry.data[index - 1]?.group
        ? [{ segments: [[item.group, "md-h"]], className: "skill-group" }] : []),
      { segments: [[item.title, titleStyle, item.url]] },
      ...(meta.length ? [{ segments: [["  " + meta.join(" · "), "t-dim"]] }] : []),
      ...(item.detail ? [{ segments: [item.detail] }] : []),
      ...(meta.length || item.detail ? [{ segments: [] }] : []),
    ];
  });
  return {
    cwd: "~/profile",
    branch: null,
    blocks: [{ cmd: `cat ${entry.label}`, out }],
  };
}

function triptych(files) {
  const loaded = files.map(
    (file) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = file;
      }),
  );
  return Promise.all(loaded).then((images) => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 188;
    const g = canvas.getContext("2d");
    const gap = 4;
    const w = (canvas.width - gap * (images.length - 1)) / images.length;
    images.forEach((img, k) => {
      const scale = Math.max(w / img.naturalWidth, canvas.height / img.naturalHeight);
      const sw = w / scale;
      const sh = canvas.height / scale;
      g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, k * (w + gap), 0, w, canvas.height);
    });
    return canvas.toDataURL("image/png");
  });
}

function moreSpec() {
  const list = childrenOf("more").map((entry) => entry.data);
  const stars = list.reduce((sum, project) => sum + (project.stars || 0), 0);
  const { share, note } = starShare(stars);
  const out = [
    fact("stars", stars, ["  ", ...gauge(share / 100, 17 + note.length), ...(note ? [[note, "t-dim"]] : [])]),
    fact("forks", list.reduce((sum, project) => sum + (project.forks || 0), 0)),
    { segments: [[pad("since"), "t-key"], month(list.map((project) => project.created).sort()[0]), ["  pushed ", "t-dim"], month(list.map((project) => project.pushed).sort().at(-1))] },
  ];
  return {
    cwd: "~/P",
    branch: null,
    blocks: [
      { cmd: "fetch more/", out },
      {
        cmd: "git log --graph more/",
        mount(host) {
          const cards = list.map((project) => ({ repo: project.repo, slug: project.repo, name: project.repo, description: project.description || "", included: false, palette: [], note: [project.language, project.license].filter(Boolean).join(" · ") }));
          const archive = createArchive(host, cards, {
            stats: Object.fromEntries(list.map((project) => [project.repo, { stars: project.stars || 0, forks: project.forks || 0, created: project.created, pushed: project.pushed }])),
            thumbs: Object.fromEntries(list.map((project) => [project.repo, project.images[0]?.file])),
            current: lastChild,
            viewport: buffer,
            onPick(card) {
              goTo(entries.find((entry) => entry.id === card.slug));
            },
          });
          if (document.activeElement === buffer) archive.focus();
          return archive.destroy;
        },
      },
    ],
  };
}

function systemSpec(entry) {
  const labFile = entry.id === "lab" || Boolean(entry.caseId);
  function mount(host, ready) {
    if (entry.id === "evidence" || ["entities", "help", "why-security"].includes(entry.id)) {
      const cleanup = entry.id === "evidence" ? mountEvidence(host, evidence)
        : entry.id === "why-security" ? mountNote(host, about.bio)
        : mountEntities(host, system, entry.id === "help");
      ready();
      return cleanup;
    }
    let disposed = false;
    let cleanup;
    import("./lab.js").then(({ mountLab }) => {
      if (!disposed) cleanup = mountLab(host, entry.caseId, system, ready);
    }).catch(() => {
      if (disposed) return;
      host.textContent = "Lab unavailable. Reopen lab/ to retry.";
      ready();
    });
    return () => {
      disposed = true;
      cleanup?.();
    };
  }
  return { cwd: "~/portfolio", branch: null, blocks: [{ cmd: `open ${entry.label}`, mount, waitForContent: labFile }] };
}

function barView(entry) {
  if (entry.kind === "system") {
    if (entry.id === "evidence") return [["RECORDS", String(evidence.length)]];
    if (entry.id === "lab" || entry.caseId) return [["CASES", String(system.current.completed.length) + "/3"]];
    return [];
  }
  if (entry.kind === "contact") return [["LINKS", fmt(contactLinks.length)]];
  if (entry.kind === "profile") return [["ITEMS", fmt(entry.data.length)]];
  if (entry.kind === "project") {
    const p = entry.data;
    return p.stars == null
      ? [["STACK", String(p.stack.length)]]
      : [["STARS", p.stars], ["FORKS", p.forks], ["WATCH", p.watchers]].filter(([, value]) => value != null).map(([name, value]) => [name, fmt(value)]);
  }
  if (entry.kind === "themes") return [["THEMES", String(themes.length)], ["BUILT-IN", String(themes.filter((theme) => theme.included).length)]];
  if (entry.kind === "work") return [["ENTRIES", String(content.work?.length || 0)]];
  if (entry.kind === "activity") return [["ENTRIES", String(content.activity?.length || 0)]];
  if (entry.kind === "more") return [["PROJECTS", String(childrenOf("more").length)]];
  if (entry.kind === "stack") return [["LANGS", String(stack.languages.length)], ["TOOLS", String(stack.tools.length)], ["AI", String(stack.ai?.length ?? 0)]];
  return snapshot ? [["REPOS", fmt(snapshot.stars.repositoryCount)], ["STARS", fmt(snapshot.stars.total)], ["FOLLOWERS", fmt(snapshot.followers)]] : [];
}

const showFile = (spec) => terminal.show(spec, !editorVisible);
let fileTransition;
function open(entry) {
  if (entry === openEntry) return;
  watch?.resetFile();
  if (openEntry && !reduced.matches) {
    fileTransition?.cancel();
    fileTransition = buffer.animate(
      [{ opacity: .5 }, { opacity: 1 }],
      { duration: 190, easing: "ease-out" }
    );
  }
  if (cleanup) cleanup();
  cleanup = null;
  hero = null;
  openEntry = entry;
  if (entry.parent) lastChild = entry.id;
  buffer.scrollTop = 0;
  buffer.dataset.kind = entry.kind;
  buffer.toggleAttribute("data-lab", entry.id === "lab" || Boolean(entry.caseId));
  buffer.setAttribute("aria-live", entry.kind === "system" ? "off" : "polite");
  system.mode(entry.id === "lab" || entry.caseId ? "lab" : "editor");
  bar.setView(barView(entry));
  if (entry.kind === "system") {
    winbar.textContent = "fish — ~/portfolio/" + entry.label;
    tabFile.textContent = "/" + entry.label;
    showFile(systemSpec(entry));
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "project") {
    const project = entry.data;
    winbar.textContent = `fish — ~/Projects/${project.repo}`;
    tabFile.textContent = `/${project.repo}`;
    showFile(projectSpec(project));
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "about") {
    winbar.textContent = `fish — ~ · ${about.name}`;
    tabFile.textContent = "/whoami";
    hero = showFile(aboutSpec());
    cleanup = () => {
      terminal.destroy();
      hero = null;
    };
  } else if (entry.kind === "contact") {
    winbar.textContent = "fish — ~ · contact.md";
    tabFile.textContent = "/contact.md";
    showFile(contactSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "stack") {
    winbar.textContent = `fish — ~ · stack`;
    tabFile.textContent = "/stack/";
    showFile(stackSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "work") {
    const orgs = (content.work || []).map((w) => w.org).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);
    winbar.textContent = orgs.length ? `work/ — ${orgs.join(" · ")}` : "work/";
    tabFile.textContent = "/work/";
    showFile(workSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "activity") {
    winbar.textContent = "activity/";
    tabFile.textContent = "/activity/";
    hero = showFile(activitySpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "profile") {
    winbar.textContent = `fish — ~/profile · ${entry.title}`;
    tabFile.textContent = `/${entry.label}`;
    showFile(profileSpec(entry));
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "more") {
    winbar.textContent = `more/ — ${childrenOf("more").length} projects`;
    tabFile.textContent = "/more/";
    showFile(moreSpec());
    cleanup = () => terminal.destroy();
  } else if (entry.kind === "themes") {
    const included = themes.filter((theme) => theme.included).length;
    winbar.textContent = `themes/ — ${themes.length} themes · ${included} built-in`;
    tabFile.textContent = "/themes/";
    showFile(themesSpec());
    cleanup = () => terminal.destroy();
  }
}

function openDrawer() {
  editor.classList.add("is-tree-open");
  tabline.setAttribute("aria-expanded", "true");
  tabToggle.textContent = "▴";
  paintKeys();
  requestAnimationFrame(() => wheel?.layout());
}

function closeDrawer() {
  editor.classList.remove("is-tree-open");
  tabline.setAttribute("aria-expanded", "false");
  tabToggle.textContent = "▾";
  paintKeys();
}

function paintFade() {
  const rest = narrow.matches ? buffer.scrollHeight - buffer.clientHeight - buffer.scrollTop - parseFloat(getComputedStyle(buffer).paddingBottom) : 0;
  buffer.classList.toggle("is-cut", rest > 1);
  if (rest > 1) buffer.style.setProperty("--fade", `${Math.round(Math.min(40, rest))}px`);
}

let fadeFrame = 0;
const queueFade = () => {
  if (fadeFrame) return;
  fadeFrame = requestAnimationFrame(() => {
    fadeFrame = 0;
    paintFade();
  });
};
new MutationObserver(queueFade).observe(buffer, { childList: true });
buffer.addEventListener("scroll", queueFade, { passive: true });
window.addEventListener("resize", queueFade);

let fitFrame = 0;
const queueFit = () => {
  if (fitFrame) return;
  fitFrame = requestAnimationFrame(() => {
    fitFrame = 0;
    refit();
  });
};
window.addEventListener("resize", queueFit);

tabline.addEventListener("click", () => (editor.classList.contains("is-tree-open") ? closeDrawer() : openDrawer()));

function findEntry(name) {
  const wanted = key(name.replace(/\/README\.md$/i, "").replace(/^~\/(Projects|profile)\/?/, ""));
  if (!wanted || ["readmemd", "about", "whoami", "home"].includes(wanted)) return entries.find((entry) => entry.kind === "about");
  if (["git", "gitlog", "log"].includes(wanted)) return entries.find((entry) => entry.kind === "stack") || entries.find((entry) => entry.kind === "about");
  return entries.find((entry) => isAvailable(entry) && (key(entry.id) === wanted || key(entry.label) === wanted));
}

let child = null;
let lastChild = "";
let selectedFile = entryFromHash()?.id || "about";
function rememberFile(entry) {
  if (selectedFile === entry.id) return;
  history.pushState(null, "", "#" + entry.id);
  selectedFile = entry.id;
}

function goTo(entry, remember = true) {
  if (remember) rememberFile(entry);
  const parent = entries.find((candidate) => candidate.id === entry.parent);
  const k = items.findIndex((item) => item.entry === (parent || entry));
  if (k < 0) return;
  child = parent ? entry : null;
  wheel.select(k);
  wheel.commitNow();
  child = null;
  open(entry);
}

function schemes(name) {
  const wanted = key(name);
  if (!wanted) return [];
  if (palettes.has(wanted)) return [wanted];
  return [...palettes.keys()].filter((candidate) => candidate.startsWith(wanted));
}

function scheme(name) {
  const found = schemes(name);
  if (found.length === 1 && applyTheme(found[0], true)) return say(`:colorscheme ${found[0]}`);
  if (found.length > 1) return say(`E185: ${found.slice(0, 4).join(" · ")}${found.length > 4 ? " …" : ""}`);
  return say(`E185: Cannot find color scheme '${name}'`);
}

function run(text) {
  const [name, ...rest] = text.trim().split(/\s+/);
  const arg = rest.join(" ");
  if (!name) return say("");
  if (/^q(a|all)?!?$/.test(name) || name === "wq" || name === "x") {
    location.assign("../code-wall.html?return=1");
    return;
  }
  if (["recruiter", "professional"].includes(name) ||
      (["e", "edit", "cd"].includes(name) && ["recruiter", "professional"].includes(key(arg)))) {
    system.mode("recruiter");
    location.assign("./recruiter/");
    return;
  }
  if (name === "intro" && !arg) {
    say("");
    document.dispatchEvent(new Event("replay-intro"));
    return;
  }
  if (name === "colorscheme" || name === "colo" || name === "theme") {
    if (!arg) {
      if (name === "theme") return goTo(entries.find((entry) => entry.kind === "themes"));
      return say(currentTheme);
    }
    return scheme(arg);
  }
  if (name === "e" || name === "edit" || name === "cd") {
    if (arg === ".." && openEntry?.parent) return goTo(entries.find((entry) => entry.id === openEntry.parent));
    const entry = findEntry(arg);
    if (entry) {
      say("");
      return goTo(entry);
    }
    return say(`E484: Can't open file ${arg}`);
  }
  if (name === "Git" || name === "git") return goTo(entries.find((entry) => entry.kind === "stack") || entries.find((entry) => entry.kind === "about"));
  const entry = !arg && key(name) && findEntry(name);
  if (entry) {
    say("");
    return goTo(entry);
  }
  if (!arg && schemes(name).length) return scheme(name);
  return say(`E492: Not an editor command: ${text.trim()}`);
}

function startCommand() {
  typingToken++;
  clearTimeout(clearTimer);
  command = "";
  typingBar = false;
  barHost.classList.add("is-typing");
  cmdNode.textContent = ":";
  watch?.traceText(cmdNode);
}

function commandKey(event) {
  event.preventDefault();
  if (event.key === "Escape") {
    command = null;
    barHost.classList.remove("is-typing");
    say("");
  } else if (event.key === "Enter") {
    const text = command;
    command = null;
    barHost.classList.remove("is-typing");
    run(text);
  } else if (event.key === "Backspace") {
    if (!command) {
      command = null;
      barHost.classList.remove("is-typing");
      say("");
      return;
    }
    command = command.slice(0, -1);
    cmdNode.textContent = `:${command}`;
    watch?.traceText(cmdNode);
  } else if (event.key.length === 1) {
    command += event.key;
    cmdNode.textContent = `:${command}`;
    watch?.traceText(cmdNode);
  }
}

document.addEventListener("keydown", (event) => {
  if (!event.repeat) watch?.pressKey(event.code, event.shiftKey);
  if (event.ctrlKey || event.metaKey || event.altKey || !booted) return;
  if (command !== null) {
    commandKey(event);
    return;
  }
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input, select, textarea, [contenteditable]:not([contenteditable='false'])")) return;
  if (target?.closest(".rack") || (target?.closest(".frame.is-xray") && ["Escape", "Enter", " "].includes(event.key))) return;
  if (event.key === ":") {
    event.preventDefault();
    startCommand();
    return;
  }
  const inBuffer = target && (target === buffer || buffer.contains(target));
  if (inBuffer) {
    const scroller = buffer.querySelector(".arc") || buffer;
    const lines = { j: 13, ArrowDown: 13, k: -13, ArrowUp: -13, d: scroller.clientHeight / 2, u: -scroller.clientHeight / 2 };
    if (event.key in lines) {
      event.preventDefault();
      scroller.scrollBy({ top: lines[event.key], behavior: !reduced.matches && !event.repeat ? "smooth" : "instant" });
    } else if (event.key === "g") scroller.scrollTo({ top: 0, behavior: reduced.matches ? "instant" : "smooth" });
    else if (event.key === "G") scroller.scrollTo({ top: scroller.scrollHeight, behavior: reduced.matches ? "instant" : "smooth" });
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      terminal.step(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === " " && !target.closest("button, a") && terminal.toggle()) event.preventDefault();
    else if (event.key === "Enter" && !target.closest("button, a") && terminal.zoom()) event.preventDefault();
    else if (event.key === "h" || event.key === "Escape") wheel.focus();
    return;
  }
  if (target?.closest("a, button:not(.wheel-item)") && event.key === "Enter") return;
  if (event.key === "j" || event.key === "ArrowDown") {
    event.preventDefault();
    wheel.step(1);
  } else if (event.key === "k" || event.key === "ArrowUp") {
    event.preventDefault();
    wheel.step(-1);
  } else if (event.key === "l" || event.key === "ArrowRight") {
    event.preventDefault();
    terminal.step(1);
  } else if (event.key === "h" || event.key === "ArrowLeft") {
    event.preventDefault();
    terminal.step(-1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    wheel.commitNow();
    const { item } = wheel.current();
    rememberFile(item.entry);
    if (openEntry?.parent === item.entry.id) open(item.entry);
    if (openEntry?.kind === "more" || openEntry?.kind === "talks") (buffer.querySelector(".arc-card") || buffer).focus({ preventScroll: true });
    else if (openEntry?.kind !== "themes") buffer.focus({ preventScroll: true });
    closeDrawer();
  } else if (event.key === "Escape") closeDrawer();
});

narrow.addEventListener("change", () => {
  closeDrawer();
  paintKeys();
});

const tips = createTips();
const family = { box: () => (openEntry?.kind === "about" && hero?.family?.()) || null, fire: (ms) => hero?.fire?.(ms) };
const den = $(".den");
let wormOn = false;
try {
  wormOn = localStorage.getItem(WORM_KEY) === "on";
} catch {}
const paintDen = () => {
  den.setAttribute("aria-pressed", String(wormOn));
  den.dataset.tip = wormOn ? "switch the worm off" : "wake the worm";
};
paintDen();
den.addEventListener("click", () => {
  wormOn = !wormOn;
  paintDen();
  watch?.setWorm(wormOn);
  try {
    if (wormOn) localStorage.setItem(WORM_KEY, "on");
    else localStorage.removeItem(WORM_KEY);
  } catch {}
});
watch = createWatch({ layer: $(".overlay"), deskHost: $(".desk"), eyeHost: document.querySelectorAll(".eye-host"), buffer, status: barHost, onState: (state) => bar.setState(state), family, den, wormOn, quietArea: readingBounds });
circuit = createCircuitBackground($(".circuit-background"), barHost, readingBounds);
let saved = null;
try {
  saved = localStorage.getItem(THEME_KEY);
} catch {}
applyTheme(saved && palettes.has(saved) ? saved : DEFAULT_THEME);

function entryFromHash() {
  try {
    const id = decodeURIComponent(location.hash.slice(1)) || "about";
    return entries.find((entry) => entry.id === id && isAvailable(entry));
  } catch {
    return undefined;
  }
}
const initialEntry = entryFromHash() || entries[0];
history.replaceState(history.state, "", "#" + initialEntry.id);
const initialItem = entries.find((entry) => entry.id === initialEntry.parent) || initialEntry;
wheel = createWheel(wheelHost, {
  items,
  days: contributionDays(),
  palettes: content.palettes,
  initial: Math.max(0, items.findIndex((item) => item.entry === initialItem)),
  onChange(item) {
    tabFile.textContent = `/${item.entry.kind === "project" ? item.entry.id : item.label}`;
  },
  onCommit(item) {
    if (!booted) return;
    const target = child?.parent === item.entry.id ? child : item.entry;
    if (openEntry !== target) open(target);
    else {
      const center = wheel.centerOf();
      if (center) watch?.focus(center.x, center.y);
    }
  },
  onPick(item) {
    rememberFile(item.entry);
    if (openEntry?.parent === item.entry.id) open(item.entry);
    if (!narrow.matches) return;
    setTimeout(() => {
      wheel.commitNow();
      closeDrawer();
      buffer.focus({ preventScroll: true });
    }, reduced.matches ? 0 : 170);
  },
});
const moreAt = items.findIndex((item) => item.entry.kind === "more");
if (moreAt >= 0)
  triptych(childrenOf("more").map((entry) => entry.data.images[0]?.file).filter(Boolean))
    .then((src) => wheel.setSrc(moreAt, src))
    .catch(() => {});
wheelHost.classList.add("is-in");
wheel.form();
booted = true;
child = initialEntry.parent ? initialEntry : null;
wheel.commitNow();
child = null;
if (!openEntry) {
  const { item } = wheel.current();
  open(item.entry);
}

async function revealEditor() {
  if (hero?.prepared) await hero.prepared;
  document.documentElement.classList.remove("editor-initializing");
  editorVisible = true;
  document.documentElement.classList.remove("editor-loading");
  document.documentElement.classList.add("editor-ready");
  terminal.startPrinting();
}
revealEditor();

window.addEventListener("hashchange", () => {
  const entry = entryFromHash();
  if (entry) {
    selectedFile = entry.id;
    if (entry !== openEntry) goTo(entry, false);
  }
});

document.querySelector(".stage").addEventListener("click", (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href^="#"]');
  const entry = link && entries.find((candidate) => isAvailable(candidate) && candidate.id === link.hash.slice(1));
  if (!entry) return;
  event.preventDefault();
  goTo(entry);
  buffer.focus({ preventScroll: true });
});

statsReady.then(() => {
  if (!snapshot) return;
  const { total, from } = snapshot.contributions;
  bar.setActivity({ counts: contributionDays().map((day) => day.count), total, from });
  wheel.setDays(contributionDays());
  if (openEntry) bar.setView(barView(openEntry));
});
