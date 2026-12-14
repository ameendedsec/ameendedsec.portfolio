const svgNS = "http://www.w3.org/2000/svg";
const pathFor = (id) => new URL(`./labs/${id}.json`, import.meta.url);

async function load(id, signal) {
  const response = await fetch(pathFor(id), { signal });
  if (!response.ok) throw new Error("Lab data unavailable");
  return response.json();
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function svg(tag, attrs) {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

function button(label, run, className = "") {
  const control = element("button", `system-button ${className}`.trim(), label);
  control.type = "button";
  control.addEventListener("click", run);
  return control;
}

function task(host, data, done) {
  const objective = element("p", "file-lede", data.objective);
  const field = element("div", "lab-field");
  const actions = element("div", "lab-actions");
  const feedback = element("p", "lab-feedback");
  feedback.setAttribute("role", "status");
  host.append(objective, field, actions, feedback);
  return { field, actions, feedback, done };
}

function routeTrace(host, data, done, system, signal) {
  const view = task(host, data, done);
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  const route = ["client"];
  let focused = "client";
  let frame = 0;
  let timer = 0;
  let hinted = false;
  const instrument = element("section", "lab-instrument route-map");
  instrument.setAttribute("aria-label", "Simulated network map");
  const graph = svg("svg", { viewBox: "0 0 436 202", class: "route-diagram", "aria-hidden": "true" });
  const connections = data.edges.map(([from, to]) => {
    const a = byId.get(from);
    const b = byId.get(to);
    const edge = svg("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: "route-edge" });
    graph.append(edge);
    return { from, to, edge };
  });
  const trace = svg("polyline", { class: "route-path" });
  const pulse = svg("circle", { class: "route-pulse", r: "5", visibility: "hidden" });
  graph.append(trace, pulse);

  const detail = element("p", "lab-detail", byId.get(focused).role);
  const routeText = element("p", "lab-route");
  routeText.setAttribute("aria-live", "polite");
  const log = element("ol", "trace-log");
  log.setAttribute("aria-label", "Simulated packet log");
  const controls = new Map();
  const mapDetails = element("details", "lab-edge-list");
  const allowed = element("ul");
  for (const [from, to] of data.edges) allowed.append(element("li", "", `${byId.get(from).label} → ${byId.get(to).label}`));
  mapDetails.append(element("summary", "", "Read the allowed connections"), allowed);
  instrument.append(graph);

  function allowedFromLast() {
    const last = route.at(-1);
    return connections.filter(({ from }) => from === last).map(({ to }) => to);
  }

  function stop() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    pulse.setAttribute("visibility", "hidden");
    system.entity("worm", "idle");
  }
  signal.addEventListener("abort", stop, { once: true });

  function draw() {
    const path = route.map((id) => {
      const { x, y } = byId.get(id);
      return `${x},${y}`;
    });
    trace.setAttribute("points", path.join(" "));
    for (const [id, control] of controls) {
      control.setAttribute("aria-pressed", String(id === focused));
      control.classList.toggle("is-plotted", route.includes(id));
      control.classList.toggle("is-suggested", hinted && allowedFromLast().includes(id));
    }
    for (const { from, to, edge } of connections) {
      edge.classList.toggle("is-hinted", hinted && from === route.at(-1) && allowedFromLast().includes(to));
    }
    routeText.textContent = "Plotted route · " + route.map((id) => byId.get(id).label).join(" → ");
    undo.disabled = route.length < 2;
    run.disabled = route.length < 2;
  }

  function inspect(node) {
    stop();
    focused = node.id;
    const canPlot = allowedFromLast().includes(node.id);
    if (canPlot) {
      route.push(node.id);
      log.replaceChildren();
      view.feedback.textContent = "";
    }
    detail.textContent = `${node.label} · ${node.role}${canPlot || route.includes(node.id) ? "" : " No direct connection from the last plotted node."}`;
    draw();
  }

  for (const node of data.nodes) {
    const control = button(node.label, () => inspect(node), "map-node");
    control.style.left = `${node.x / 436 * 100}%`;
    control.style.top = `${node.y / 202 * 100}%`;
    controls.set(node.id, control);
    instrument.append(control);
  }

  const undo = button("Undo hop", () => {
    stop();
    route.pop();
    focused = route.at(-1);
    detail.textContent = byId.get(focused).role;
    log.replaceChildren();
    view.feedback.textContent = "";
    draw();
  });

  function finish() {
    stop();
    const complete = route.join() === data.solution.join();
    view.feedback.textContent = complete
      ? "Trace complete. " + data.explanation
      : "The packet stopped before reaching the app on its public route. Undo the last hop and inspect the remaining connection.";
    if (complete) view.done();
  }

  const run = button("Send packet", () => {
    stop();
    hinted = false;
    draw();
    view.feedback.textContent = "";
    const items = route.map((id, index) => element("li", "", index ? `Forwarded to ${byId.get(id).label}` : "Packet queued at client"));
    log.replaceChildren();
    if (system.current.reducedMotion) {
      log.append(...items);
      finish();
      return;
    }
    system.entity("worm", "tracing");
    log.append(items[0]);
    const distance = trace.getTotalLength();
    const interval = 360;
    for (let index = 1; index < route.length; index++) {
      items[index].hidden = true;
      log.append(items[index]);
    }
    const started = performance.now();
    pulse.setAttribute("visibility", "visible");
    function animate(now) {
      const progress = Math.max(0, Math.min(1, (now - started) / (interval * (route.length - 1))));
      const point = trace.getPointAtLength(distance * progress);
      pulse.setAttribute("cx", point.x);
      pulse.setAttribute("cy", point.y);
      for (let index = 1; index < items.length; index++) if (progress * (items.length - 1) >= index) items[index].hidden = false;
      if (progress < 1) frame = requestAnimationFrame(animate);
      else timer = setTimeout(finish, 170);
    }
    frame = requestAnimationFrame(animate);
  }, "primary");

  view.field.append(instrument, routeText, view.actions, detail, mapDetails);
  view.actions.append(run, undo, button("WORM hint", () => {
    hinted = true;
    view.feedback.textContent = data.hint;
    system.entity("worm", "tracing");
    draw();
  }), button("Reset", () => {
    stop();
    route.splice(1);
    focused = "client";
    hinted = false;
    log.replaceChildren();
    detail.textContent = byId.get(focused).role;
    view.feedback.textContent = "";
    draw();
  }));
  view.feedback.before(log);
  draw();
}

function responseInspector(host, data, done, system) {
  const view = task(host, data, done);
  const panel = element("section", "lab-instrument response-panel");
  panel.setAttribute("aria-label", "Response evidence");
  const selector = element("div", "response-tabs");
  const source = element("div", "response-lines");
  const insight = element("section", "response-insight");
  const heading = element("h3", "", "Select a response line");
  const explanation = element("p", "", "Inspect the sample and mark the findings you would address.");
  const marked = new Set();
  const lines = [];
  const findings = new Map(data.choices.map((choice) => [choice.id, choice]));
  let active;
  let showReview = false;
  let hints = false;
  const changes = element("p", "file-meta");

  function paint() {
    original.setAttribute("aria-pressed", String(!showReview));
    review.setAttribute("aria-pressed", String(showReview));
    changes.textContent = `${marked.size} marked · ${data.solution.length} to find`;
    for (const { item, control, value, badge } of lines) {
      const selected = marked.has(item.id);
      control.setAttribute("aria-pressed", String(active?.id === item.id));
      control.classList.toggle("is-hinted", hints && data.solution.includes(item.id));
      value.textContent = showReview && selected && item.review ? item.review : item.text;
      badge.textContent = selected ? "Marked" : item.missing ? "Absent" : "";
    }
    mark.hidden = !active?.id;
    if (active?.id) mark.textContent = marked.has(active.id) ? "Remove finding" : "Mark finding";
  }

  function inspect(item) {
    active = item;
    heading.textContent = item.label;
    explanation.textContent = findings.get(item.id)?.reason || item.note;
    system.entity("eye", "inspecting");
    paint();
  }

  const original = button("Original", () => { showReview = false; paint(); });
  const review = button("Review", () => { showReview = true; paint(); });
  selector.append(original, review, changes);
  const mark = button("Mark finding", () => {
    if (marked.has(active.id)) marked.delete(active.id);
    else marked.add(active.id);
    view.feedback.textContent = "";
    paint();
  });
  insight.append(element("p", "file-label", "EYE / EVIDENCE"), heading, explanation, mark);
  for (const [index, item] of data.response.entries()) {
    const control = button("", () => inspect(item), "response-line");
    const number = element("span", "line-no", String(index + 1).padStart(2, "0"));
    number.setAttribute("aria-hidden", "true");
    const value = element("code", "", item.text);
    const badge = element("span", "response-flag");
    control.append(number, value, badge);
    if (item.missing) control.classList.add("is-missing");
    source.append(control);
    lines.push({ item, control, value, badge });
  }
  panel.append(selector, source, insight);
  view.field.append(panel);

  view.actions.append(button("Submit review", () => {
    if (marked.size === data.solution.length && data.solution.every((id) => marked.has(id))) {
      showReview = true;
      paint();
      view.feedback.textContent = "Analysis complete. The review shows the two changed headers and the new policy slot.";
      view.done();
    } else view.feedback.textContent = "Check the marked findings. Look for missing protections and unnecessary information in the original response.";
  }, "primary"), button("EYE hint", () => {
    hints = true;
    system.entity("eye", "inspecting");
    view.feedback.textContent = data.hint;
    paint();
  }), button("Reset", () => {
    marked.clear();
    active = null;
    hints = false;
    showReview = false;
    heading.textContent = "Select a response line";
    explanation.textContent = "Inspect the sample and mark the findings you would address.";
    view.feedback.textContent = "";
    system.entity("eye", "idle");
    paint();
  }));
  paint();
}

function shipmentIncident(host, data, done, system, signal) {
  const view = task(host, data, done);
  const readings = data.readings;
  const answer = readings.findIndex((temperature) => temperature > data.limit);
  const scope = element("section", "lab-instrument shipment-scope");
  scope.setAttribute("aria-label", "Shipment timeline");
  const graphFrame = element("div", "shipment-grid");
  const graph = svg("svg", { viewBox: "0 0 440 175", class: "shipment-graph", "aria-hidden": "true" });
  const x = (index) => 22 + index / (readings.length - 1) * 396;
  const y = (value) => 151 - (value - 3) * 20;
  const trace = readings.map((value, index) => `${x(index)},${y(value)}`);
  graph.append(svg("polygon", { class: "shipment-area", points: `22,160 ${trace.join(" ")} 418,160` }));
  graph.append(svg("line", { class: "shipment-limit", x1: "14", x2: "426", y1: y(data.limit), y2: y(data.limit) }));
  graph.append(svg("polyline", { class: "shipment-line", points: trace.join(" ") }));
  const crosshair = svg("line", { class: "shipment-crosshair", y1: "14", y2: "160" });
  const pulse = svg("circle", { class: "shipment-pulse", r: "5.5" });
  graph.append(crosshair, pulse);
  const controls = element("div", "shipment-point-controls");
  const label = element("label", "file-label", "Review timeline");
  const slider = element("input", "shipment-scrub");
  slider.type = "range";
  slider.min = "0";
  slider.max = String(readings.length - 1);
  slider.step = "1";
  label.append(slider);
  const now = element("div", "shipment-readout");
  const temp = element("strong", "reading-temperature");
  const stamp = element("span", "file-meta");
  const state = element("span", "reading-state");
  now.append(temp, stamp, state);
  const points = [];
  const sampleLabel = (index) => `+${index * data.intervalMinutes} min · ${readings[index]} °C`;
  let current = 0;
  let timer;

  function stop() {
    clearTimeout(timer);
    system.entity("ghost", "idle");
  }
  signal.addEventListener("abort", stop, { once: true });

  function select(index) {
    current = index;
    slider.value = String(index);
    slider.setAttribute("aria-valuetext", sampleLabel(index));
    temp.textContent = `${readings[index]} °C`;
    stamp.textContent = `+${index * data.intervalMinutes} min / SAMPLE ${index + 1}`;
    const high = readings[index] > data.limit;
    state.textContent = high ? "Above example limit" : "Within example limit";
    state.classList.toggle("is-high", high);
    crosshair.setAttribute("x1", x(index));
    crosshair.setAttribute("x2", x(index));
    pulse.setAttribute("cx", x(index));
    pulse.setAttribute("cy", y(readings[index]));
    for (const [k, control] of points.entries()) control.setAttribute("aria-pressed", String(k === index));
  }

  function manual(index) {
    stop();
    view.feedback.textContent = "";
    select(index);
  }

  for (const [index] of readings.entries()) {
    const point = button(String(index * data.intervalMinutes), () => manual(index), "shipment-point");
    point.setAttribute("aria-label", sampleLabel(index));
    points.push(point);
    controls.append(point);
  }
  slider.addEventListener("input", () => manual(Number(slider.value)));
  graphFrame.append(graph);
  scope.append(now, graphFrame, controls, label);
  select(0);
  view.field.append(element("p", "file-meta", data.notice), element("p", "lab-shipment", data.shipment),
    element("p", "file-meta", `Comparison threshold · ${data.limit} °C`), scope);

  function replay(index) {
    select(index);
    if (index === readings.length - 1) {
      stop();
      view.feedback.textContent = "Replay complete. Scrub back to the first crossing.";
    } else timer = setTimeout(() => replay(index + 1), 275);
  }

  view.actions.append(button("Log first crossing", () => {
    stop();
    if (current === answer) {
      view.feedback.textContent = `Case closed. ${sampleLabel(answer)} was the first crossing. ${data.explanation}`;
      view.done();
    } else view.feedback.textContent = "Review the timeline and log the earliest sample above the limit.";
  }, "primary"), button("GHOST replay", () => {
    stop();
    view.feedback.textContent = "";
    system.entity("ghost", "replaying");
    replay(system.current.reducedMotion ? readings.length - 1 : 0);
  }), button("Hint", () => { view.feedback.textContent = data.hint; }), button("Reset", () => manual(0)));
}

const scenarios = {
  "route-trace": routeTrace,
  "web-response": responseInspector,
  "chainshield-demo": shipmentIncident,
};

export function mountLab(host, id, system, onReady) {
  host.className += " system-view lab";
  const events = new AbortController();
  const { signal } = events;
  const loading = element("p", "file-meta", "Loading local case files…");
  host.append(loading);
  load("index", signal).then(async (cases) => {
    if (signal.aborted) return;
    const selected = Object.hasOwn(scenarios, id) && cases.find((item) => item.id === id);
    if (selected) {
      const data = await load(selected.id, signal);
      if (signal.aborted) return;
      const back = element("a", "inspection-link", "← All labs");
      back.href = "#lab";
      host.replaceChildren(back, element("p", "file-label lab-kicker", `CASE ${selected.number} / ${selected.label}`),
        element("h2", "file-heading", selected.title));
      const scenario = scenarios[selected.id];
      scenario(host, data, () => system.complete(selected.id), system, signal);
    } else {
      const index = element("div", "lab-index");
      for (const item of cases) {
        const card = element("a", "lab-card");
        card.href = "#lab-" + item.id;
        card.append(element("span", "file-label", `${item.number} / ${item.label}`),
          element("strong", "", item.title),
          element("span", "lab-card-summary", item.summary),
          element("span", "lab-card-status", system.current.completed.includes(item.id) ? "Complete" : "Open case ↗"));
        index.append(card);
      }
      const footer = element("p", "file-meta", `${system.current.completed.length} of ${cases.length} cases complete.`);
      if (system.current.discovered.includes("why-security")) {
        const secret = element("a", "inspection-link", "Read ~/notes/why-security.md");
        secret.href = "#why-security";
        footer.append(" ", secret);
      }
      host.replaceChildren(element("p", "file-label", "LOCAL SCENARIOS"),
        element("h2", "file-heading", "Investigation Lab"),
        element("p", "file-lede", "Follow a route, review a response, or reconstruct a shipment incident. Each case uses local sample data and can be reset."),
        index, footer);
    }
    onReady?.();
  }).catch(() => {
    if (signal.aborted) return;
    loading.textContent = "This case could not load. Reopen lab/ to try again.";
    onReady?.();
  });
  return () => {
    events.abort();
    for (const name of ["worm", "eye", "ghost"]) system.entity(name, "idle");
  };
}
