import { collectEvidence } from "../site/evidence.js";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const link = (label, url) => url ? `<a href="${esc(url)}">${esc(label)}</a>` : "";
const list = (values) => values.join(" · ");

export function quicklook(config, content) {
  const { identity, links, work, skills } = config;
  const education = work.filter((entry) => entry.kind === "education");
  const groupedSkills = Map.groupBy(skills, (item) => item.group || "Skills");
  const achievements = collectEvidence(content).filter((item) => item.type === "achievement");
  return `<section class="intro" aria-labelledby="name">
    <div class="identity">
      <p class="eyebrow">QUICKLOOK / PROFILE</p>
      <h1 id="name">${esc(identity.name)}</h1>
      <p class="lede">BCA cybersecurity student at REVA University in Bengaluru. Exploring how networks and web applications work and building interfaces that make technical systems easier to understand.</p>
      <nav class="contacts" aria-label="Contact">${links.map(({ label, url }) => link(label, url)).join("")}</nav>
    </div>
    <figure><img src="portrait.webp" width="384" height="384" alt="Black-and-white portrait of Rahil Ameen S"><figcaption>Rahil Ameen S · Bengaluru</figcaption></figure>
  </section>
  <div class="quick-grid">
    <section class="selected" aria-labelledby="selected"><h2 id="selected">Selected work</h2>
      ${content.projects.map((project) => `<article>
        <h3>${esc(project.name)}</h3>
        <p>${esc(project.description)}</p>
        <p>${esc(project.contribution || project.detail)}</p>
        ${project.outcome ? `<p class="outcome">${esc(project.outcome)}</p>` : ""}
        <p class="stack">${esc(list(project.stack))}</p>
        <div class="case-links">${link("Case file", `../?from-wall=1#${project.repo}`)} ${link("Source", project.github)} ${link("Live site", project.liveUrl)}</div>
      </article>`).join("")}
    </section>
    <aside class="details">
      <section aria-labelledby="education"><h2 id="education">Education</h2>
        ${education.map((item) => `<p><strong>${esc(item.title)}</strong><br>${esc(list([item.org, item.when]))}<br>${esc(item.where)}</p>`).join("")}
      </section>
      <section aria-labelledby="skills"><h2 id="skills">Skills</h2>
        ${[...groupedSkills].map(([group, items]) => `<h3>${esc(group)}</h3><p>${esc(list(items.map((item) => item.title)))}</p>`).join("")}
      </section>
      <section aria-labelledby="achievements"><h2 id="achievements">Selected achievements</h2>
        ${achievements.map((item) => `<p><strong>${esc(item.title)}</strong><br>${esc(list([item.issuer, item.date].filter(Boolean)))}
          <small>${item.evidenceUrl ? link(item.sourceLabel, item.evidenceUrl) : "Portfolio listed"}</small></p>`).join("")}
      </section>
    </aside>
  </div>`;
}
