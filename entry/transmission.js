import { gsap } from "gsap";
import { playCue } from "./audio.js";
import { motionReduced } from "./world-state.js";

const sessionKey = document.documentElement.dataset.introSession;
const path = new URL("./assets/photocopy.webp", import.meta.url);
gsap.ticker.lagSmoothing(0);

export function loadImage(url) {
  const image = new Image();
  image.src = url;
  return image.decode().then(() => image).catch(() => null);
}

export function firstVisit() {
  const query = new URLSearchParams(location.search);
  if (motionReduced() || query.has("still")) return false;
  try { return !sessionStorage.getItem(sessionKey); }
  catch { return true; }
}

export function createTransmission({ onCut, onClose }) {
  const dialog = document.getElementById("transmission");
  const ui = dialog.querySelector(".transmission-ui");
  const canvas = document.getElementById("transmission-canvas");
  const art = dialog.querySelector(".transmission-art");
  const title = document.getElementById("transmission-title");
  const subtitle = dialog.querySelector(".stencil-subtitle");
  const skip = document.getElementById("skip-intro");
  const enter = document.getElementById("enter-world");
  const status = document.getElementById("transmission-status");
  const task = document.getElementById("loading-task");
  const progress = document.getElementById("intro-progress");
  const meter = dialog.querySelector(".meter");
  const labels = new Map([
    ["artwork", "Preparing the artwork"],
    ["portrait", "Preparing the portrait"],
    ["engine", "Loading the rooftop renderer"],
    ["scene", "Rendering the rooftop"]
  ]);
  const segments = [...labels.keys()].map(() => {
    const segment = document.createElement("i");
    meter.append(segment);
    return segment;
  });

  title.setAttribute("aria-label", title.textContent);
  const letters = [...title.textContent].map((letter) => {
    const span = document.createElement("span");
    span.setAttribute("aria-hidden", "true");
    span.textContent = letter;
    return span;
  });
  title.replaceChildren(...letters);
  const completed = new Set();
  const visual = { clock: 0, reveal: 0, interference: .8, cut: 0 };
  let image;
  let inFlightArtwork;
  let shader;
  let timeline;
  let exit;
  let allowAuto = false;
  let readyPlayed = false;
  let lowMotion = false;
  let lastTick = 0;
  let generation = 0;
  let staticWorld = false;

  function draw() {
    if (!dialog.open || document.hidden) return;
    const now = performance.now();
    if (now - lastTick < 31) return;
    lastTick = now;
    visual.clock = now / 1000 % 60;
    shader?.draw(visual);
    if (!shader) {
      art.style.setProperty("--paper", String(visual.reveal));
      art.style.setProperty("--ink-width", String(.14 + visual.reveal * .8 + visual.cut * 9));
      if (visual.cut > .18) {
        const edge = Math.min(51, (visual.cut - .18) * 72);
        art.style.maskImage = `linear-gradient(90deg, #000 ${50 - edge}%, transparent ${51 - edge}%, transparent ${49 + edge}%, #000 ${50 + edge}%)`;
      }
    }
  }

  function updateReadiness() {
    const ready = completed.size === labels.size;
    enter.hidden = !ready || !dialog.open;
    if (!dialog.open) return;
    progress.value = completed.size;
    const finished = [...labels.keys()].map((key) => completed.has(key));
    segments.forEach((segment, index) => segment.classList.toggle("is-ready", finished[index]));
    task.textContent = ready
      ? staticWorld ? "Static rooftop ready" : "Rooftop ready"
      : labels.get([...labels.keys()].find((key) => !completed.has(key)));
    if (ready && dialog.dataset.phase !== "signal" && (!readyPlayed || allowAuto)) {
      readyPlayed = true;
      status.textContent = "Connection established";
    }
    if (ready && allowAuto && !lowMotion) leave();
  }

  function finish(key, fallback = false) {
    completed.add(key);
    if (key === "scene") staticWorld = fallback;
    updateReadiness();
  }

  function prepareArtwork() {
    inFlightArtwork ??= loadImage(path).then((result) => {
      image = result;
      finish("artwork");
      return result;
    });
    return inFlightArtwork;
  }

  function activateShader(epoch) {
    return Promise.all([prepareArtwork(), import("./ink.js")]).then(([artwork, { createInk }]) => {
      if (!artwork || !dialog.open || epoch !== generation || lowMotion) return;
      dialog.classList.add("has-shader");
      try {
        shader = createInk(canvas, artwork, () => {
          shader?.destroy();
          shader = undefined;
          dialog.classList.remove("has-shader");
        });
        if (!shader) dialog.classList.remove("has-shader");
        else shader.draw(visual);
      } catch {
        dialog.classList.remove("has-shader");
      }
    }).catch(() => {});
  }

  function show() {
    if (dialog.open) return;
    generation++;
    allowAuto = false;
    readyPlayed = false;
    lowMotion = motionReduced() || new URLSearchParams(location.search).has("still");
    lastTick = 0;
    dialog.dataset.phase = lowMotion ? "ready" : "signal";
    delete dialog.dataset.transition;
    status.textContent = lowMotion ? "Transmission" : "Incoming transmission";
    Object.assign(visual, { reveal: lowMotion ? 1 : 0, interference: lowMotion ? 0 : .8, cut: 0 });
    art.style.removeProperty("mask-image");
    art.style.setProperty("--paper", String(visual.reveal));
    art.style.setProperty("--ink-width", String(lowMotion ? .8 : 0));
    gsap.set(ui, { clearProps: "opacity" });
    gsap.set([subtitle, ...letters], { clearProps: "clipPath,transform" });
    dialog.showModal();
    skip.focus({ preventScroll: true });
    try { sessionStorage.setItem(sessionKey, "seen"); } catch {}
    updateReadiness();

    if (lowMotion) {
      prepareArtwork();
      return;
    }
    activateShader(generation);
    playCue("signal");
    gsap.ticker.add(draw);
    timeline = gsap.timeline();
    timeline
      .to(visual, { interference: .38, duration: .39, ease: "steps(6)" }, 0)
      .call(() => {
        dialog.dataset.phase = "takeover";
        status.textContent = "Decoding identity";
        playCue("click");
      }, [], .40)
      .to(visual, { reveal: 1, interference: .57, duration: .77, ease: "steps(10)" }, .40)
      .call(() => {
        dialog.dataset.phase = "identity";
        playCue("identity");
        updateReadiness();
      }, [], 1.18)
      .fromTo(letters, {
        x: (index) => index % 2 ? 23 : -28,
        clipPath: "inset(62% 0 34% 0)"
      }, {
        x: 0, clipPath: "inset(0% 0 0% 0)", duration: .60, stagger: .037, ease: "steps(6)"
      }, 1.18)
      .fromTo(subtitle, { clipPath: "inset(0 100% 0 0)" }, {
        clipPath: "inset(0 0 0 0)", duration: .37, ease: "steps(7)"
      }, 1.72)
      .to(visual, { interference: .13, duration: .9, ease: "power3.out" }, 1.22)
      .call(() => {
        dialog.dataset.phase = "ready";
        allowAuto = true;
        updateReadiness();
      }, [], 2.23);
  }

  function close() {
    timeline?.kill();
    timeline = undefined;
    exit?.kill();
    exit = undefined;
    gsap.ticker.remove(draw);
    shader?.destroy();
    shader = undefined;
    generation++;
    dialog.classList.remove("has-shader");
    dialog.close();
    onClose();
  }

  function leave() {
    if (exit || !dialog.open || completed.size !== labels.size) return;
    timeline?.kill();
    if (lowMotion) {
      playCue("connect");
      onCut(false);
      close();
      return;
    }
    dialog.dataset.phase = "ready";
    dialog.dataset.transition = "ink";
    gsap.set([subtitle, ...letters], { x: 0, clipPath: "inset(0 0 0 0)" });
    visual.reveal = 1;
    playCue("connect");
    exit = gsap.timeline({ onComplete: () => close() })
      .to(ui, { opacity: 0, duration: .19, ease: "power1.out" }, 0)
      .to(visual, { cut: 1.07, interference: .3, duration: .66, ease: "power2.inOut" }, 0)
      .call(() => onCut(true), [], .26);
  }

  function skipNow() {
    if (!dialog.open) return;
    onCut(false);
    close();
  }

  skip.addEventListener("click", skipNow);
  enter.addEventListener("click", leave);
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); skipNow(); });
  document.addEventListener("experience-change", ({ detail }) => {
    if (detail.key === "motion" && detail.value) skipNow();
  });

  return { show, finish, get open() { return dialog.open; } };
}
