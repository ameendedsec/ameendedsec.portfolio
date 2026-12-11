export const profile = {
  name: "Rahil Ameen S",
  givenName: "RAHIL",
  nameSuffix: "AMEEN S",
  heroSummary: "Cybersecurity student at REVA University exploring digital systems, security engineering, and practical software.",
  biography: "I study BCA with a cybersecurity focus at REVA University in Bengaluru. I’m interested in application and network security, Linux, AI-powered systems, and the design of useful software.",
  introduction: "I’m Rahil. I like taking systems apart to understand how they work and how to make them more secure.",
  title: "Cybersecurity student",
  university: "REVA University",
  program: "BCA / Cybersecurity",
  location: "Bengaluru, India",
  summary: "I study cybersecurity and build software. I’m interested in application security, network security, Linux, and AI-powered systems.",
  linkedin: "https://www.linkedin.com/in/rahil-ameen-s78664",
  github: "https://github.com/ameendedsec"
};

export const projects = {
  chainshield: {
    name: "ChainShield AI 2.0",
    category: "SAP Hackfest / Supply chain risk intelligence",
    status: "Offline-first prototype",
    summary: "An offline-first prototype for spotting disruptions in temperature-sensitive pharmaceutical shipments.",
    stack: ["React", "TypeScript", "Python", "FastAPI", "SQLite", "JSON fixtures"],
    context: "Temperature-sensitive shipments can show signs of disruption across logistics, quality, inventory, and financial data. Reviewing those signals separately makes it harder to decide what to investigate.",
    workflow: "The offline walkthrough uses three sample shipments. A React interface presents the information, and a Python orchestrator coordinates six deterministic responsibility modules using local data.",
    contribution: "Frontend development, research, UI design, and presentation.",
    outcome: "The team qualified for the SAP Hackfest grand finale through REVA University’s regional selection.",
    next: "A future iteration could validate the workflow against real shipment data, broaden the range of failure scenarios, and test explanations with reviewers. The design documents optional Gemini-assisted explanations."
  },
  karnataka: {
    name: "Explore Karnataka",
    category: "Web experience / Regional travel guide",
    status: "Frontend project",
    summary: "A guide to Karnataka’s heritage, tourist destinations, landscapes, and food.",
    stack: ["HTML", "CSS", "JavaScript"],
    workflow: "Section navigation groups destinations and travel information. The JavaScript gallery supports category filters and an image lightbox.",
    repo: "https://github.com/ameendedsec/explorekarnataka"
  },
  calculator: {
    name: "Love Calculator",
    category: "Frontend foundations",
    status: "Learning project",
    summary: "A playful two-name calculator that displays a randomly generated score.",
    stack: ["HTML", "CSS", "JavaScript"],
    workflow: "The project reads two name fields, generates a whole-number score from 0 to 100, and updates the page with the result.",
    repo: "https://github.com/ameendedsec/lvecalc"
  }
};

export const archive = [
  { label: "SAP Hackfest grand finale qualification", organization: "REVA University regional selection", date: "2026", description: "The ChainShield AI team qualified for the grand finale with an offline-first pharmaceutical cold-chain decision-support prototype.", project: "chainshield" },
  { label: "Capture the Flag participation", organization: "Kristu Jayanti", description: "Took part in a cybersecurity CTF as part of ongoing practical security learning." },
  { label: "Generative AI learning", organization: "Oracle", description: "Explored generative AI concepts through Oracle learning materials." },
  { label: "Cybersecurity workshops", organization: "Learning & community", description: "Participated in cybersecurity workshops and technology events." }
];

export const feeds = [
  { id: "main", label: "Main / Rooftop", position: [12, 9, 16], target: [0, 1, -1] },
  { id: "portrait", label: "Portrait", position: [-3.7, 3.6, 3.6], target: [-6.25, 2.55, -4.35] },
  { id: "workstation", label: "Workstation", position: [4.4, 3.75, 8.4], target: [-1, 1.5, 2.5] },
  { id: "network", label: "Network equipment", position: [8, 4.7, 5.95], target: [4.2, 1.35, -.8] },
  { id: "overview", label: "Rooftop overview", position: [2, 21, 12], target: [0, 0, -1] }
];

export const objects = [
  { id: "portrait", name: profile.name, short: "Portrait", category: "PROFILE / PORTRAIT", description: `${profile.title} at ${profile.university}, ${profile.location}. ${profile.summary}`, actions: [["Profile", "dossier", "profile"], ["LinkedIn", "external", profile.linkedin]] },
  { id: "laptop", name: projects.chainshield.name, short: "Project laptop", category: projects.chainshield.category, description: `${projects.chainshield.status}. ${projects.chainshield.summary} ${projects.chainshield.stack.join(" · ")}.`, actions: [["Open case study", "dossier", "chainshield"], ["All projects", "projects"]] },
  { id: "router", name: "Network router", short: "Router", category: "CYBER LAB / ROUTING", description: "A fictional router for the portfolio lab. Rotate tiles and trace how a path connects two simulated endpoints.", actions: [["Play network bypass", "puzzles"], ["Network map", "network"]] },
  { id: "camera", name: "Virtual camera", short: "Camera", category: "VIEWPOINT CONTROL", description: "Switch to a rooftop overview in the rendered scene. Use Cameras on the phone to select any viewpoint.", actions: [["Rooftop overview", "camera", "overview"], ["Choose a camera", "phone", "cameras"]] },
  { id: "archive", name: "Digital archive", short: "Archive", category: "EDUCATION & EVENTS", description: "Explore workshop participation, CTF learning, and the SAP Hackfest qualification.", actions: [["Open archive", "archive"]] },
  { id: "cube", name: "Cyber cube", short: "Cyber cube", category: "SIX-FACE NAVIGATOR", description: "Turn the cube and select a face to navigate to a portfolio section.", actions: [["Open the cube", "cube"]] },
  { id: "comms", name: "Communication device", short: "Intercom", category: "CONTACT", description: "Find Rahil’s public LinkedIn and GitHub profiles.", actions: [["Open contact", "contact"], ["Open phone", "phone", "contact"]] },
  { id: "terminal", name: "Terminal workstation", short: "Terminal", category: "LOCAL TERMINAL", description: "Browse the portfolio, switch cameras, and toggle NetHack using local commands.", actions: [["Open terminal", "terminal"]] },
  { id: "graffiti", name: "Cut the noise", short: "Graffiti", category: "AMEEN_S ORIGINAL STENCIL", description: "An original mark painted on the rooftop wall. It leads to a note about how the portfolio was built.", actions: [["Read developer note", "note"]] }
];

export const interests = [
  { title: "Network security", description: "Exploring network boundaries, routing, and the flow of traffic through connected systems.", action: ["Play the routing puzzle", "puzzles"] },
  { title: "Web application security", description: "Learning how browser behavior, application inputs, and authentication affect software design.", action: ["See web projects", "projects"] },
  { title: "Linux", description: "Building familiarity with the command line and day-to-day system administration concepts.", action: ["Open the simulated terminal", "terminal"] },
  { title: "Vulnerability assessment", description: "Learning how to identify and document weaknesses in controlled exercises.", action: ["See practical learning", "archive"] },
  { title: "Information security", description: "Exploring how systems protect the confidentiality, integrity, and availability of information.", action: ["View education", "profile"] },
  { title: "Programming", description: "Practicing frontend development and using code to communicate useful information.", action: ["See selected work", "projects"] },
  { title: "Security automation", description: "Interested in repeatable workflows and decision support for complex systems.", action: ["Read the ChainShield case study", "dossier", "chainshield"] },
  { title: "Projects", description: "ChainShield AI 2.0, Explore Karnataka, and Love Calculator.", action: ["Open project archive", "projects"] }
];
