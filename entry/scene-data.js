export const feeds = [
  { id: "main", label: "Rooftop", position: [12, 9, 16], target: [0, 1, -1] },
  { id: "portrait", label: "Portrait", position: [-3.7, 3.6, 3.6], target: [-6.25, 2.55, -4.35] },
  { id: "workstation", label: "Workstation", position: [4.4, 3.75, 8.4], target: [-1, 1.5, 2.5] },
  { id: "network", label: "Network", position: [8, 4.7, 5.95], target: [4.2, 1.35, -.8] },
  { id: "overview", label: "Overview", position: [2, 21, 12], target: [0, 0, -1] }
];

export const objects = [
  { id: "portrait", name: "Portrait", text: "Rahil Ameen S studies BCA Cybersecurity at REVA University in Bengaluru.", link: ["Open profile", "./site/#about"] },
  { id: "laptop", name: "Project laptop", text: "ChainShield AI 2.0 explores offline decision support for temperature-sensitive shipments.", link: ["Open the case study", "./site/#chainshield-ai-2.0"] },
  { id: "router", name: "Router", text: "Select the Network viewpoint to examine the simulated rooftop equipment.", feed: "network" },
  { id: "camera", name: "Camera", text: "The overview camera looks down on the entire rooftop.", feed: "overview" },
  { id: "archive", name: "Archive", text: "Explore REVA University, SAP Hackfest, and practical cybersecurity learning.", link: ["Open activity", "./site/#activity"] },
  { id: "cube", name: "Cyber cube", text: "Open the Neovim editor to navigate project files and the tech stack.", link: ["Open stack", "./site/#stack"] },
  { id: "comms", name: "Intercom", text: "The editor links to Rahil’s public GitHub and LinkedIn profiles.", link: ["Open links", "./site/#about"] },
  { id: "terminal", name: "Terminal", text: "Browse the terminal-style portfolio with j, k, and Enter.", link: ["Open Neovim", "./site/"] },
  { id: "graffiti", name: "Stencil", text: "Cut the noise. An original stencil painted onto the rooftop wall." }
];
