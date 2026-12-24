let muted = false;
let ctx: AudioContext | null = null;

export function loadMuted() {
  try {
    muted = localStorage.getItem("hunt-muted") === "1";
  } catch {
    muted = false;
  }
  return muted;
}

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem("hunt-muted", next ? "1" : "0");
  } catch {
    /* ignore quota */
  }
}

function audio() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Call synchronously from a user gesture so later response sounds are not autoplay-blocked. */
export function primeSound() {
  if (!muted) audio();
}

function blip(
  a: AudioContext,
  freq: number,
  at: number,
  dur: number,
  type: OscillatorType,
  volume: number,
) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(volume, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

export function playChime() {
  if (muted) return;
  const a = audio();
  const t = a.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    blip(a, freq, t + i * 0.09, 0.16, "square", 0.06);
  });
}

export function playWrong() {
  if (muted) return;
  const a = audio();
  const t = a.currentTime;
  blip(a, 110, t, 0.18, "sawtooth", 0.05);
  blip(a, 70, t + 0.12, 0.22, "square", 0.04);
}

export function playFanfare() {
  if (muted) return;
  const a = audio();
  const t = a.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((freq, i) => {
    blip(a, freq, t + i * 0.12, 0.2, "square", 0.06);
  });
}
