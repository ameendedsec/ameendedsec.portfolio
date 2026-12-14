import { collectEvidence } from "../site/evidence.js";

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);
const link = (label, url, className = "") => url ? `<a class="${className}" href="${esc(url)}">${esc(label)} <span aria-hidden="true">↗</span></a>` : "";
const list = (values) => values.filter(Boolean).join(" · ");

function projectArt(project) {
  if (project.repo === "chainshield-ai-2.0") {
    const trace = [4, 4.2, 4, 4.5, 4.7, 5.2, 6.1, 7.4, 8.3, 9];
    return `<figure class="project-art cold-art" aria-label="Illustrative shipment temperature trace">
      <figcaption><span>CHAINSHIELD / SAMPLE TRACE</span><span>TEMPERATURE</span></figcaption>
      <div class="cold-scale"><strong>4 → 9<span> °C</span></strong><span>EXAMPLE LIMIT · 8 °C</span></div>
      <div class="cold-bars" aria-hidden="true">${trace.map((value) => `<i style="--level:${value * 10}%" ${value > 8 ? 'class="over-limit"' : ""}></i>`).join("")}</div>
    </figure>`;
  }
  const image = project.images[0];
  return image ? `<figure class="project-art travel-art"><img src="../${esc(image.file)}" alt="${esc(image.alt)}" loading="lazy"><figcaption>HAMPI · TRAVEL ILLUSTRATION</figcaption></figure>` : "";
}

function credential(item, photo) {
  const details = list([item.issuer, item.date]);
  return `<div class="credential${photo ? " has-certificate" : ""}">
    <dt>${esc(item.title)}</dt>
    <dd>${esc(details)}</dd>
    ${photo ? `<dd class="certificate-photo">
      <a href="${esc(photo.file)}" target="_blank" rel="noopener" aria-label="${esc(`View full certificate for ${item.title}`)}">
        <img src="${esc(photo.thumbnail)}" alt="${esc(`${item.title} certificate awarded to Rahil Ameen S`)}"
          width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async">
        <span aria-hidden="true">View certificate ↗</span>
      </a>
    </dd>` : ""}
    ${item.evidenceUrl ? `<dd>${link(item.sourceLabel, item.evidenceUrl)}</dd>` : ""}
  </div>`;
}

export function professionalProfile(config, content) {
  const { identity, links, work, skills } = config;
  const education = work.filter((entry) => entry.kind === "education");
  const groupedSkills = Map.groupBy(skills, (item) => item.group || "Skills");
  const evidence = collectEvidence(content).filter((item) => item.type !== "project");
  const photos = new Map((config.certifications || []).map(({ title, photo }) => [title, photo]));
  const linkByLabel = new Map(links.map(({ label, url }) => [label, url]));
  return `<section class="intro" aria-labelledby="name">
    <div class="identity">
      <p class="eyebrow"><span class="signal-dot" aria-hidden="true"></span> CYBERSECURITY · BENGALURU</p>
      <h1 id="name">${esc(identity.name)}</h1>
      <p class="lede">I’m a BCA cybersecurity student at REVA University. I study how networks and web applications behave, and build interfaces that help people act on technical information.</p>
      <div class="actions"><a class="solid" href="#work">View selected work <span aria-hidden="true">↓</span></a>
        ${link("LinkedIn", linkByLabel.get("LinkedIn"), "plain-link")}</div>
    </div>
    <figure class="identity-photo"><img src="portrait.webp" width="384" height="384" alt="Black-and-white portrait of Rahil Ameen S"><figcaption><span>RAHIL AMEEN S</span><span>BENGALURU, IN</span></figcaption></figure>
  </section>
  <section class="portfolio-section" id="work" aria-labelledby="work-title">
    <header class="section-head">
      <p class="eyebrow">PROJECTS</p><h2 id="work-title">Selected work</h2>
    </header>
    <div class="project-list">
      ${content.projects.map((project) => `<article class="project">
        ${projectArt(project)}
        <div class="project-body">
          <p class="eyebrow">${esc(project.repo === "chainshield-ai-2.0" ? "SAP HACKFEST · TEAM STARDUST" : "WEB DEVELOPMENT · TRAVEL")}</p>
          <h3>${esc(project.name)}</h3>
          <p>${esc(project.description)}</p>
          <p>${esc(project.contribution || project.detail)}</p>
          ${project.sections?.length ? `<p>${esc(project.sections.find((section) => section.title === "Sandbox validation")?.text)}</p>` : ""}
          ${project.outcome ? `<p class="outcome">${esc(project.outcome)}</p>` : ""}
          <ul class="stack" aria-label="Technologies">${project.stack.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
          <div class="case-links">${link(project.liveUrl ? "Live site" : "Open case file", project.liveUrl || `../?from-wall=1#${project.repo}`, "solid")}
            ${link(project.liveUrl ? "Source code" : "Illustrative demo", project.github || "../?from-wall=1#lab-chainshield-demo", "plain-link")}</div>
        </div>
      </article>`).join("")}
    </div>
  </section>
  <section class="portfolio-section" id="background" aria-labelledby="background-title">
    <header class="section-head">
      <p class="eyebrow">PROFILE</p><h2 id="background-title">Education &amp; skills</h2>
    </header>
    ${education.map((item) => `<article class="education"><div><p class="eyebrow">EDUCATION · ${esc(item.when)}</p><h3>${esc(item.title)}</h3><p>${esc(list([item.org, item.where]))}</p></div><p>${esc(item.desc)}</p></article>`).join("")}
    <div class="skills-grid">
      ${[...groupedSkills].map(([group, items]) => `<section><h3>${esc(group)}</h3><ul>${items.map((item) => `<li>${esc(item.title)}</li>`).join("")}</ul></section>`).join("")}
    </div>
  </section>
  <section class="portfolio-section credentials" id="credentials" aria-labelledby="credentials-title">
    <header class="section-head"><p class="eyebrow">TRAINING &amp; RECOGNITION</p><h2 id="credentials-title">Credentials</h2></header>
    <dl class="credential-list">
      ${evidence.map((item) => credential(item, photos.get(item.title))).join("")}
    </dl>
    <a class="plain-link" href="../?from-wall=1#evidence">View evidence register ↗</a>
  </section>
  <section class="contact-panel" id="contact" aria-labelledby="contact-title">
    <div><p class="eyebrow">CONTACT</p><h2 id="contact-title">Get in touch</h2><p>For conversations about cybersecurity or projects, reach me on LinkedIn.</p></div>
    <nav aria-label="Contact links">${links.map(({ label, url }) => link(label, url)).join("")}</nav>
  </section>`;
}
