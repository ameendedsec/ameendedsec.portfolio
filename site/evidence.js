function record(item, type) {
  const evidenceUrl = item.evidenceUrl || null;
  return {
    id: type + "-" + item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""),
    type,
    title: item.title,
    issuer: item.org || null,
    date: item.date || null,
    evidenceUrl,
    sourceLabel: item.sourceLabel || (evidenceUrl ? "Supporting source" : null),
    status: evidenceUrl ? "evidence-linked" : "listed",
    context: item.detail || null,
    caseUrl: item.url?.startsWith("#") ? item.url : null,
  };
}

// Internal case files provide context, while source links attach supporting evidence.
export function collectEvidence(content) {
  return [
    ...(content.achievements || []).map((item) => record(item, "achievement")),
    ...(content.certifications || []).map((item) => record(item, "certificate")),
    ...content.projects.map((project) => record({
      title: project.name,
      detail: project.description,
      evidenceUrl: project.github || null,
      sourceLabel: project.github ? "Project repository" : null,
      url: "#" + project.repo,
    }, "project")),
  ];
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function anchor(text, href) {
  const link = element("a", "inspection-link", text);
  link.href = href;
  return link;
}

export function mountEvidence(host, records) {
  host.className += " system-view evidence-view";
  const heading = element("h2", "file-heading", "Evidence");
  const intro = element("p", "file-lede", "Project sources, achievements, and credentials listed in this portfolio.");
  host.append(heading, intro);
  for (const [label, items] of [
    ["Linked evidence", records.filter(({ status }) => status === "evidence-linked")],
    ["Listed records", records.filter(({ status }) => status === "listed")],
  ]) {
    if (!items.length) continue;
    const section = element("section", "evidence-section");
    section.append(element("h3", "file-label", label));
    for (const item of items) {
      const article = element("article", "evidence-entry");
      article.id = item.id;
      article.dataset.evidenceStatus = item.status;
      article.append(element("h4", "", item.title));
      const context = [item.type, item.issuer, item.date].filter(Boolean).join(" · ");
      article.append(element("p", "file-meta", context));
      if (item.context) article.append(element("p", "", item.context));
      if (item.evidenceUrl) article.append(anchor(item.sourceLabel, item.evidenceUrl));
      if (item.caseUrl) article.append(anchor("Open case file", item.caseUrl));
      section.append(article);
    }
    host.append(section);
  }
}

export function mountCaseFile(host, project, system) {
  host.className += " system-view case-file";
  host.append(element("h2", "file-heading", "Case notes"));
  for (const [label, text] of [
    ["Overview", project.detail],
    ...(project.sections || []).map(({ title, text }) => [title, text]),
    ["My contribution", project.contribution],
    ["Outcome", project.outcome],
    ["Stack", project.stack.join(" · ")],
  ]) {
    if (!text) continue;
    const section = element("section", "case-note");
    section.append(element("h3", "file-label", label), element("p", "", text));
    host.append(section);
  }
  if (project.repo === "chainshield-ai-2.0") {
    host.append(anchor("Open the illustrative incident replay ↗", "#lab-chainshield-demo"));
  }
  const button = element("button", "system-button eye-toggle", "EYE · Inspect evidence");
  button.type = "button";
  const region = element("section", "inspection");
  region.id = "case-inspection";
  region.hidden = true;
  button.setAttribute("aria-controls", region.id);
  button.setAttribute("aria-expanded", "false");
  region.append(element("h3", "file-label", "Evidence register"));
  if (project.github) region.append(anchor("Project repository", project.github));
  else region.append(element("p", "", "The SAP Hackfest presentation documents the prototype and its sandbox test. The interactive shipment example uses illustrative data."));
  if (project.images.length) {
    const list = element("ul", "artifact-list");
    for (const image of project.images) {
      const item = element("li");
      item.append(anchor(image.label || "Project image", image.file), element("p", "", image.alt));
      list.append(item);
    }
    region.append(element("p", "file-meta", "Gallery artifacts · Generated illustrations"), list);
  }
  host.append(button, region);
  button.addEventListener("click", () => {
    const open = region.hidden;
    const update = () => {
      region.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      system.entity("eye", open ? "inspecting" : "idle");
    };
    if (system.current.capabilities.transitions && !system.current.reducedMotion) document.startViewTransition(update);
    else update();
  });
  return () => system.entity("eye", "idle");
}
