const narrow = matchMedia("(max-width: 700px)");

function rgbOf(value, fallback) {
  const probe = document.createElement("canvas").getContext("2d");
  probe.fillStyle = value || fallback;
  const color = probe.fillStyle;
  if (color.startsWith("#")) return [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16)).join(",");
  return (color.match(/\d+/g) || [125, 133, 129]).slice(0, 3).join(",");
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const fmt = (value) => Math.round(value).toLocaleString("en-US").replace(/,/g, "'");

export function createBar(host) {
  const cols = host.querySelector(".bar-cols");
  const values = Object.fromEntries([...host.querySelectorAll("[data-k]")].map((node) => [node.dataset.k, node]));
  const hunt = host.querySelector(".hunt");
  const keys = host.querySelector(".keys");
  const graph = host.querySelector(".bar-graph");
  const den = host.querySelector(".den");
  const canvas = graph.querySelector("canvas");
  const span = graph.querySelector(".span");
  const end = graph.querySelector(".end");
  const g = canvas.getContext("2d");
  let typing = false;
  let repairing = false;
  let experience = {};
  let watchState;
  let colors = null;
  let activity = null;

  function setView(list) {
    cols.replaceChildren(
      ...list.map(([name, value]) => {
        const col = make("p", "col");
        col.append(make("span", "label", name), make("span", "value", value));
        return col;
      }),
    );
  }

  function paintGhost() {
    const replaying = experience.ghost === "replaying";
    values.ghost.textContent = replaying ? "replaying" : typing ? "typing" : repairing ? "repairing" : "idle";
    values.ghost.classList.toggle("is-hot", replaying || typing || repairing);
  }

  function setState({ worm, eye, ghost }) {
    watchState = { worm, eye, ghost };
    const tracing = experience.worm === "tracing";
    const inspecting = experience.eye === "inspecting";
    values.worm.textContent = tracing ? "tracing" : worm.text;
    values.worm.classList.toggle("is-hot", tracing || worm.hot);
    values.eye.textContent = inspecting ? "inspecting" : eye.text;
    values.eye.classList.toggle("is-hot", inspecting || eye.hot);
    hunt.textContent = worm.label || "";
    repairing = ghost === "repairing";
    paintGhost();
  }

  function setExperience(next) {
    experience = next;
    if (watchState) setState(watchState);
  }

  function setTyping(on) {
    typing = on;
    paintGhost();
  }

  function setKeys(text) {
    keys.textContent = text;
  }

  function draw() {
    if (!colors) return;
    const n = narrow.matches ? 28 : 56;
    const counts = (activity?.counts || []).slice(-n);
    const w = n * 3 - 1;
    const h = 15;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const top = Math.max(1, ...counts.filter((count) => count !== null));
    const shift = n - counts.length;
    const first = counts.findIndex((count) => count !== null);
    if (first > 0) {
      g.fillStyle = `rgba(${colors.dim},0.55)`;
      for (let y = 0; y < h; y += 2) g.fillRect((shift + first) * 3 - 2, y, 1, 1);
    }
    counts.forEach((count, k) => {
      if (count === null) return;
      const bar = 1 + (h - 1) * Math.min(1, count / top);
      g.fillStyle = k === counts.length - 1 ? `rgba(${colors.accent},0.95)` : `rgba(${colors.dim},0.75)`;
      g.fillRect((shift + k) * 3, h - bar, 2, bar);
    });
    span.textContent = narrow.matches ? "GITHUB" : "GITHUB ACTIVITY · 56 D";
    end.textContent = activity ? fmt(activity.total) : "";
  }

  function setActivity(data) {
    activity = data;
    graph.dataset.tip = `GitHub contributions per day · ${fmt(data.total)} since ${data.from}`;
    draw();
  }

  function recolor() {
    const style = getComputedStyle(document.body);
    colors = { dim: rgbOf(style.getPropertyValue("--dim").trim(), "#7d8581"), accent: rgbOf(style.getPropertyValue("--accent").trim(), "#ff2fb3") };
    draw();
  }

  narrow.addEventListener("change", draw);
  if (den) new ResizeObserver(() => (den.style.right = `${graph.offsetWidth + 2}px`)).observe(graph);
  recolor();
  paintGhost();
  return { setView, setState, setExperience, setTyping, setKeys, setActivity, recolor };
}
