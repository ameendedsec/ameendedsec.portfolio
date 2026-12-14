const entityInfo = [
  ["WORM", "Pathfinder", "Highlights allowed connections in Route Trace when you request a hint.", "#lab-route-trace", "Open Route Trace"],
  ["EYE", "Inspector", "Opens the evidence register in case files and points to details in a sample web response.", "#explore-karnataka", "Inspect a case file"],
  ["GHOST", "Guide", "Replays a fixed walkthrough on request. You can follow the steps at your own pace.", "#lab-chainshield-demo", "Open the shipment replay"],
];

function create(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

export function mountEntities(host, system, help) {
  host.className += " system-view";
  host.append(create("h2", help ? "Editor help" : "System entities", "file-heading"));
  if (help) {
    const commands = create("p", "Use : to enter a command. Open files with :e whoami or :e evidence. Try :lab, :entities, :recruiter, :theme, or :intro.");
    const keys = create("p", "Use j/k or ↑/↓ to preview files and Enter to open. Tab reaches links and controls. Back and Forward revisit opened files.");
    host.append(commands, keys);
  }
  if (!help) host.append(create("p", "Use the three built-in assistants for lab hints, case evidence, and a guided walkthrough.", "file-lede"));
  for (const [name, role, description, url, label] of entityInfo) {
    const section = create("section", "", "case-note");
    const link = create("a", label, "inspection-link");
    link.href = url;
    section.append(create("h3", `${name} / ${role}`, "file-label"), create("p", description), link);
    host.append(section);
  }
  const replay = create("button", "GHOST · Replay editor guide", "system-button");
  replay.type = "button";
  const guide = create("ol", "", "ghost-guide");
  const status = create("p", "", "file-meta");
  status.setAttribute("role", "status");
  host.append(replay, guide, status);
  let timer;
  const steps = ["Open whoami to meet Rahil.", "Open a case file to examine the work and its evidence.", "Try a local simulation in lab/ or open Professional Mode."];
  function show(index) {
    guide.append(create("li", steps[index]));
    if (index < steps.length - 1 && !system.current.reducedMotion) timer = setTimeout(() => show(index + 1), 620);
    else {
      if (index < steps.length - 1) guide.append(...steps.slice(index + 1).map((text) => create("li", text)));
      status.textContent = "Editor guide complete.";
      system.entity("ghost", "idle");
    }
  }
  replay.addEventListener("click", () => {
    clearTimeout(timer);
    guide.replaceChildren();
    status.textContent = "";
    system.entity("ghost", "replaying");
    show(0);
  });
  return () => {
    clearTimeout(timer);
    system.entity("ghost", "idle");
  };
}

export function mountNote(host, bio) {
  host.className += " system-view";
  host.append(create("h2", "Why security?", "file-heading"),
    create("p", "From Rahil’s whoami profile", "file-meta"),
    ...bio.slice(0, 2).map((text) => create("p", text)));
}
