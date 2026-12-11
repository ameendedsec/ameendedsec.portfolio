const settingsKey = "ameen-underground";
const media = matchMedia("(prefers-reduced-motion: reduce)");

function savedSettings() {
  try { return JSON.parse(localStorage.getItem(settingsKey)) || {}; }
  catch { return {}; }
}

const saved = savedSettings();
export const state = {
  mode: saved.mode === "professional" ? "professional" : "immersive",
  quality: ["auto", "low", "high"].includes(saved.quality) ? saved.quality : "auto",
  motion: saved.motion === true,
  sound: saved.sound === true,
  volume: Number.isFinite(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : .45,
  scan: false,
  feed: "main"
};

export const motionReduced = () => state.motion || media.matches;
let audio;

export function set(key, value) {
  if (state[key] === value) return;
  state[key] = value;
  if (key !== "scan" && key !== "feed") {
    const { mode, quality, motion, sound, volume } = state;
    try { localStorage.setItem(settingsKey, JSON.stringify({ mode, quality, motion, sound, volume })); }
    catch { /* Preferences remain available for the current visit. */ }
  }
  document.dispatchEvent(new CustomEvent("experience-change", { detail: { key, value } }));
}

export function sound(kind = "select") {
  if (!state.sound) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  audio ??= new AudioEngine();
  if (audio.state === "suspended" && !navigator.userActivation?.isActive) return;
  const tones = {
    select: [290],
    camera: [230, 345],
    scan: [220, 440],
    solved: [262, 330, 392, 523]
  };
  audio.resume().then(() => {
    tones[kind].forEach((frequency, index) => {
      const start = audio.currentTime + index * .06;
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(.001, start);
      envelope.gain.exponentialRampToValueAtTime(.13 * state.volume + .001, start + .018);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .102);
      oscillator.connect(envelope).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .11);
    });
  }).catch(() => {});
}

export function go(action, value) {
  document.dispatchEvent(new CustomEvent("portfolio-action", { detail: { action, value } }));
}

media.addEventListener("change", () =>
  document.dispatchEvent(new CustomEvent("experience-change", { detail: { key: "motion", value: state.motion } }))
);
