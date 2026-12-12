const storageKey = "ameens.intro-sound";
let enabled = false;
let audio;
try { enabled = localStorage.getItem(storageKey) === "on"; } catch {}

export const isSoundOn = () => enabled;

export function prepareSound() {
  if (!enabled) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    audio ??= new AudioEngine();
    audio.resume().catch(() => {});
  } catch {}
}

export function setSound(value) {
  enabled = value;
  try { localStorage.setItem(storageKey, value ? "on" : "off"); } catch {}
  if (value) prepareSound();
}

export function playCue(kind) {
  if (!enabled || audio?.state !== "running") return;
  const now = audio.currentTime;
  const level = audio.createGain();
  level.connect(audio.destination);

  if (kind === "signal") {
    const frames = Math.floor(audio.sampleRate * .18);
    const buffer = audio.createBuffer(1, frames, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1550;
    source.buffer = buffer;
    source.connect(filter).connect(level);
    level.gain.value = .045;
    source.start();
    return;
  }

  const [from, to, length] = {
    click: [150, 69, .065],
    identity: [118, 43, .20],
    connect: [246, 392, .16]
  }[kind];
  const tone = audio.createOscillator();
  tone.type = kind === "connect" ? "sine" : "triangle";
  tone.frequency.setValueAtTime(from, now);
  tone.frequency.exponentialRampToValueAtTime(to, now + length);
  level.gain.setValueAtTime(.001, now);
  level.gain.linearRampToValueAtTime(.045, now + .014);
  level.gain.exponentialRampToValueAtTime(.001, now + length);
  tone.connect(level);
  tone.start(now);
  tone.stop(now + length);
}
