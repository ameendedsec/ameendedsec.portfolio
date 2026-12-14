// Each thumbnail uses the active editor palette and leaves room for the
// scroll wheel's own caption. Geometry is in a 150 × 94 pixel tile.
export function paintWheelArt(g, kind, colors) {
  if (!["about", "contact", "skills", "certifications", "achievements", "stack", "work", "lab", "evidence", "entities", "chainshield-ai-2.0", "explore-karnataka"].includes(kind)) return;

  const { ink, accent, paper } = colors;
  const stroke = (path, color = ink, alpha = 0.78, width = 1.4) => {
    g.strokeStyle = `rgba(${color},${alpha})`;
    g.lineWidth = width;
    g.stroke(new Path2D(path));
  };
  const fill = (path, color, alpha) => {
    g.fillStyle = `rgba(${color},${alpha})`;
    g.fill(new Path2D(path));
  };

  g.save();
  g.beginPath();
  g.rect(4, 4, 142, 74);
  g.clip();
  g.translate(75, 41);

  const halo = g.createRadialGradient(0, 0, 4, 0, 0, 61);
  halo.addColorStop(0, `rgba(${accent},0.14)`);
  halo.addColorStop(1, `rgba(${accent},0)`);
  g.fillStyle = halo;
  g.fillRect(-72, -39, 144, 78);
  for (let x = -63; x <= 63; x += 9) {
    for (let y = -33; y <= 30; y += 9) {
      g.fillStyle = `rgba(${ink},${(x + 63) % 27 === 0 && (y + 33) % 27 === 0 ? 0.34 : 0.13})`;
      g.fillRect(x, y, 1, 1);
    }
  }
  stroke("M-62 -20v-10h10 M62 -20v-10h-10 M-62 20v10h10 M62 20v10h-10", ink, 0.34, 1);
  g.lineJoin = "round";
  g.lineCap = "round";

  switch (kind) {
    case "lab": {
      stroke("M-40-13h37v27h44 M-3-13v-13h30", ink, .65);
      stroke("M-40-13h37v27h44", accent, 1, 2);
      for (const [x, y] of [[-40, -13], [-3, -13], [27, -26], [41, 14]]) {
        fill(`M${x - 3} ${y - 3}h6v6h-6Z`, ink, 1);
      }
      break;
    }
    case "evidence": {
      stroke("M-38-23h34l6 7h35v39h-75Z", ink, .82);
      stroke("m-23-6h45m-45 8h32m-32 8h24", accent, .8);
      break;
    }
    case "entities": {
      for (const x of [-30, 0, 30]) {
        stroke(`M${x - 11} 0l11-11 11 11-11 11Z`, ink, .76);
        fill(`M${x - 2} -2h4v4h-4Z`, accent, 1);
      }
      break;
    }
    case "chainshield-ai-2.0": {
      stroke("M-48-23v46h96", ink, 0.58, 1);
      g.setLineDash([3, 3]);
      stroke("M-48-9h96", accent, 0.58, 1);
      g.setLineDash([]);
      stroke("M-46 13l12-3 9 4 10-5 9 2 11-5 11-15 10-9 8 4 10-3", accent, 1, 2.5);
      fill("M40-19h6v6h-6Z", ink, 1);
      break;
    }
    case "about": {
      const card = "M-37-22h68l6 6v38h-74Z";
      const silhouette = "M-31 16v-4c0-4 4-7 9-9-3-3-5-7-5-11 0-5 3-9 8-9s9 4 9 9c0 4-2 8-5 11 5 2 9 5 9 9v4Z";
      fill(card, accent, 0.08);
      stroke(card);
      fill(silhouette, accent, 0.14);
      stroke(silhouette, accent, 0.94, 1.6);
      stroke("M3-5l6 5-6 5 M13 5h10", accent, 0.96, 1.8);
      stroke("M-32-1h32 M3 13h22", ink, 0.5, 1);
      fill("M-48-2h4v4h-4Z M44-2h4v4h-4Z", accent, 0.72);
      break;
    }
    case "contact": {
      const envelope = "M-30-18h60v36h-60Z";
      fill(envelope, accent, 0.12);
      stroke(envelope, ink, 0.85, 1.55);
      stroke("M-30-18 0 3 30-18 M-30 18l18-16 M30 18 12 2", accent, 0.95, 1.5);
      stroke("M-47-9h9 M-47 0h9 M38 0h9 M38 9h9", ink, 0.58, 1);
      fill("M-50-11h4v4h-4Z M46 7h4v4h-4Z", accent, 0.88);
      break;
    }
    case "skills": {
      const chip = "M-22 -21H15L22 -14V21H-22Z";
      g.fillStyle = paper;
      g.fill(new Path2D(chip));
      stroke(chip);
      stroke("M-16 -14H15V14H-16Z", ink, 0.34, 1);
      for (const x of [-12, 0, 12]) stroke(`M${x} -21v-8 M${x} 21v8`, ink, 0.5, 1);
      for (const y of [-11, 0, 11]) stroke(`M-22 ${y}h-9 M22 ${y}h9`, ink, 0.5, 1);
      stroke("M-10 -6l7 6-7 6 M0 6h10", accent, 0.96, 1.9);
      fill("M-40 -2h4v4h-4Z M36 -2h4v4h-4Z", accent, 0.75);
      break;
    }
    case "certifications": {
      const document = "M-31 -21H32V21H-31Z";
      fill(document, accent, 0.06);
      stroke(document);
      stroke("M-25 -15H26 M-25 15H4 M-22 -7H1 M-22 0H-5 M-22 7H-12", ink, 0.59, 1.2);
      stroke("M13 7l-2 21 7-4 6 4-2-21", accent, 0.62, 1.3);
      const seal = "M18 -11l4 3 5 1 1 5 3 4-3 4-1 5-5 1-4 3-4-3-5-1-1-5-3-4 3-4 1-5 5-1Z";
      g.fillStyle = paper;
      g.fill(new Path2D(seal));
      stroke(seal, accent, 0.86, 1.45);
      stroke("M13 2l3 3 7-7", accent, 0.96, 1.65);
      break;
    }
    case "achievements": {
      const trophy = "M-16 -19H16V-7C16 4 9 11 0 12C-9 11-16 4-16-7Z";
      fill(trophy, accent, 0.2);
      stroke(trophy, accent, 0.98, 1.7);
      stroke("M-16 -15H-28V-10C-28-1-22 4-13 5 M16 -15H28V-10C28-1 22 4 13 5 M0 12v9 M-12 26h24l-4-5H-8Z");
      fill("M0 -15l2.3 5 5.4.6-4 3.7 1 5.4L0 -3l-4.7 2.7 1-5.4-4-3.7 5.4-.6Z", accent, 0.95);
      stroke("M-43 -5h8 M-39 -9v8 M35 4h8 M39 0v8", accent, 0.68, 1);
      break;
    }
    case "stack": {
      for (const y of [12, 3, -7]) {
        const layer = `M0 ${y - 13}L34 ${y} 0 ${y + 13} -34 ${y}Z`;
        g.fillStyle = paper;
        g.fill(new Path2D(layer));
        fill(layer, accent, y === -7 ? 0.19 : 0.05);
        stroke(layer, y === -7 ? accent : ink, y === -7 ? 0.96 : 0.62, 1.45);
      }
      stroke("M-11 -7l11-4 11 4-11 4Z M0-11v8", ink, 0.7, 1);
      stroke("M-47 -7h7 M40 -7h7 M-47 12h7 M40 12h7", accent, 0.67, 1);
      break;
    }
    case "work": {
      const folder = "M-32 19v-41h22l7 7h35v34Z";
      fill(folder, accent, 0.09);
      stroke(folder);
      stroke("M-32 -9H32 M-19 5H17 M-19 1v8 M-1 1v8 M17 1v8", ink, 0.67, 1.2);
      fill("M-21 3h4v4h-4Z M-3 3h4v4h-4Z M15 3h4v4h-4Z", accent, 0.9);
      stroke("M-23 13h8 M-5 13h8 M13 13h8", ink, 0.55, 1);
      break;
    }
    case "explore-karnataka": {
      for (let ring = 0; ring < 7; ring++) {
        g.beginPath();
        const scale = 16 + ring * 7;
        for (let i = 0; i <= 96; i++) {
          const a = i / 96 * Math.PI * 2;
          const r = scale + 5 * Math.sin(a * 3 + ring * 0.56) + 3 * Math.cos(a * 5);
          const x = -9 + Math.cos(a) * r * 1.42;
          const y = 2 + Math.sin(a) * r * 0.68;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.lineWidth = ring % 3 === 0 ? 1 : 0.7;
        g.strokeStyle = `rgba(${ink},${ring % 3 === 0 ? 0.44 : 0.22})`;
        g.stroke();
      }
      g.setLineDash([2, 3]);
      stroke("M-34 20L-22 10-8 14 1 4 12 9 19 15", accent, 0.8, 1);
      g.setLineDash([]);
      const pin = "M19 15C16 11 8 3 8-4a11 11 0 1 1 22 0c0 7-8 15-11 19Z";
      g.fillStyle = paper;
      g.fill(new Path2D(pin));
      fill(pin, accent, 0.2);
      stroke(pin, accent, 0.98, 1.7);
      stroke("M22 -4a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z", accent, 0.9, 1.4);
      break;
    }
  }
  g.restore();
}
