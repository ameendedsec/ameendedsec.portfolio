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

function routeTrace(host, data, done, system) {
  const view = task(host, data, done);
  const byId = new Map(data.nodes.map((node) => [node.id, node]));
  const route = ["client"];
  const graph = svg("svg", { viewBox: "0 0 436 202", class: "route-diagram", "aria-hidden": "true" });
  const edge = (a, b, className) => {
    const source = byId.get(a), destination = byId.get(b);
    return svg("line", { x1: source.x, y1: source.y, x2: destination.x, y2: destination.y, class: className });
  };
  for (const [a, b] of data.edges) graph.append(edge(a, b, "route-edge"));
  const trace = svg("polyline", { class: "route-path", pathLength: "1" });
  graph.append(trace);
  for (const { x, y, label } of data.nodes) {
    const mark = svg("text", { x, y: y - 19, "text-anchor": "middle" });
    mark.textContent = label;
    graph.append(svg("circle", { cx: x, cy: y, r: 8 }), mark);
  }

  const detail = element("p", "lab-detail", byId.get("client").role);
  const nodes = element("div", "lab-node-list");
  const routeText = element("p", "lab-route");
  routeText.setAttribute("aria-live", "polite");
  const stepLabel = element("label", "file-label", "Next connection");
  const step = element("select", "lab-select");
  stepLabel.append(step);
  const mapDetails = element("details", "lab-edge-list");
  const allowed = element("ul");
  for (const [a, b] of data.edges) allowed.append(element("li", "", `${byId.get(a).label} to ${byId.get(b).label}`));
  mapDetails.append(element("summary", "", "Read the allowed connections"), allowed);
  for (const node of data.nodes) nodes.append(button(node.label, () => { detail.textContent = node.role; }));
  view.field.append(graph, nodes, detail, mapDetails, routeText, stepLabel);

  function update() {
    routeText.textContent = "Route · " + route.map((id) => byId.get(id).label).join(" → ");
    const next = data.edges.filter(([source]) => source === route.at(-1)).map(([, target]) => target);
    const options = next.map((id) => new Option(byId.get(id).label, id));
    step.replaceChildren(...(options.length ? options : [new Option("No onward connections", "")]));
    step.disabled = !options.length;
    add.disabled = step.disabled;
    trace.classList.remove("is-running");
    trace.removeAttribute("points");
  }

  const add = button("Add connection", () => {
    if (!step.value) return;
    route.push(step.value);
    update();
  });
  const run = button("Run trace", () => {
    const points = route.map((id) => {
      const { x, y } = byId.get(id);
      return `${x},${y}`;
    });
    trace.setAttribute("points", points.join(" "));
    trace.classList.add("is-running");
    if (route.join() === data.solution.join()) {
      view.feedback.textContent = "Trace complete. " + data.explanation;
      view.done();
    } else {
      view.feedback.textContent = "The request has not reached the app on the expected route. Continue toward the app or reset to try again.";
    }
  }, "primary");
  view.actions.append(add, run, button("Hint", () => {
    view.feedback.textContent = data.hint;
    system.entity("worm", "tracing");
    graph.classList.add("has-hint");
  }), button("Reset", () => {
    route.splice(1);
    view.feedback.textContent = "";
    system.entity("worm", "idle");
    graph.classList.remove("has-hint");
    update();
  }));
  update();
}

function responseInspector(host, data, done, system) {
  const view = task(host, data, done);
  const response = element("pre", "sample-response");
  response.append(element("code", "", data.response.join("\n")));
  const fieldset = element("fieldset", "lab-choices");
  fieldset.append(element("legend", "file-label", "Changes to apply"));
  for (const choice of data.choices) {
    const label = element("label", "lab-choice");
    const input = element("input");
    input.type = "checkbox";
    input.value = choice.id;
    label.append(input, document.createTextNode(choice.label));
    fieldset.append(label);
  }
  const reasons = element("ul", "lab-reasons");
  reasons.hidden = true;
  view.field.append(response, fieldset);
  host.append(reasons);
  view.actions.append(button("Check response", () => {
    const choices = [...fieldset.querySelectorAll(":checked")].map((input) => input.value);
    if (choices.length === data.solution.length && data.solution.every((id) => choices.includes(id))) {
      view.feedback.textContent = "Analysis complete. All three changes improve this response.";
      reasons.replaceChildren(...data.choices.map((choice) => element("li", "", choice.reason)));
      reasons.hidden = false;
      view.done();
    } else {
      view.feedback.textContent = "Review the sample. Select the three changes that would improve it.";
      reasons.hidden = true;
    }
  }, "primary"), button("EYE hint", () => {
    view.feedback.textContent = data.hint;
    response.classList.add("is-inspected");
    system.entity("eye", "inspecting");
  }), button("Reset", () => {
    for (const input of fieldset.querySelectorAll("input")) input.checked = false;
    response.classList.remove("is-inspected");
    system.entity("eye", "idle");
    reasons.hidden = true;
    view.feedback.textContent = "";
  }));
}

function shipmentIncident(host, data, done, system, signal) {
  const view = task(host, data, done);
  const readings = data.readings;
  const answer = readings.findIndex((temperature) => temperature > data.limit);
  const choices = element("fieldset", "lab-choices shipment-log");
  choices.append(element("legend", "file-label", "First reading above the limit"));
  const chart = element("div", "shipment-chart");
  chart.setAttribute("aria-hidden", "true");
  const max = Math.max(...readings) + 1;
  chart.style.setProperty("--limit", `${data.limit / max * 100}%`);
  const replayStatus = element("p", "lab-detail", "Read all the samples below or replay them with GHOST.");
  const sampleLabel = (index) => `+${index * data.intervalMinutes} min · ${readings[index]} °C`;
  const bars = readings.map((value, index) => {
    const bar = element("span", value > data.limit ? "is-high" : "");
    bar.style.height = `${value / max * 100}%`;
    chart.append(bar);
    const label = element("label", "lab-choice");
    const input = element("input");
    input.type = "radio";
    input.name = "shipment-reading";
    input.value = String(index);
    label.append(input, document.createTextNode(sampleLabel(index)));
    choices.append(label);
    return bar;
  });
  view.field.append(element("p", "file-meta", data.notice), element("p", "lab-shipment", data.shipment),
    element("p", "file-meta", `Example limit · ${data.limit} °C`), chart, replayStatus, choices);

  let timer;
  function stop() {
    clearTimeout(timer);
    system.entity("ghost", "idle");
    for (const bar of bars) bar.classList.remove("is-current");
  }
  signal.addEventListener("abort", stop, { once: true });
  function replay(index) {
    if (index === readings.length || system.current.reducedMotion) {
      stop();
      replayStatus.textContent = "Replay complete. Choose which reading first crossed the limit.";
      return;
    }
    bars[index - 1]?.classList.remove("is-current");
    bars[index].classList.add("is-current");
    replayStatus.textContent = `GHOST · ${sampleLabel(index)}`;
    timer = setTimeout(() => replay(index + 1), 250);
  }
  view.actions.append(button("Check finding", () => {
    const selected = choices.querySelector(":checked");
    if (selected && Number(selected.value) === answer) {
      view.feedback.textContent = `Case closed. ${sampleLabel(answer)} was the first crossing. ${data.explanation}`;
      view.done();
    } else view.feedback.textContent = "Choose the earliest reading that is above the limit.";
  }, "primary"), button("GHOST replay", () => {
    stop();
    system.entity("ghost", "replaying");
    replay(0);
  }), button("Hint", () => { view.feedback.textContent = data.hint; }), button("Reset", () => {
    stop();
    for (const input of choices.querySelectorAll("input")) input.checked = false;
    replayStatus.textContent = "Read all the samples below or replay them with GHOST.";
    view.feedback.textContent = "";
  }));
}

const scenarios = {
  "route-trace": routeTrace,
  "web-response": responseInspector,
  "chainshield-demo": shipmentIncident,
};

export function mountLab(host, id, system) {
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
      host.replaceChildren(element("p", "file-label", "AMEEN_OS / LOCAL SCENARIOS"),
        element("h2", "file-heading", "Investigation Lab"),
        element("p", "file-lede", "Follow a route, review a response, or reconstruct a shipment incident. Each case uses local sample data and can be reset."),
        index, footer);
    }
  }).catch(() => {
    if (!signal.aborted) loading.textContent = "This case could not load. Reopen lab/ to try again.";
  });
  return () => {
    events.abort();
    for (const name of ["worm", "eye", "ghost"]) system.entity(name, "idle");
  };
}
