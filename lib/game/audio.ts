import { PHONE_BALANCE } from "./balance";

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
}

export type UiSfxCue =
  | "hover"
  | "click"
  | "confirm"
  | "cancel"
  | "panel_open"
  | "panel_close"
  | "error"
  | "reward";

export type GameSfxCue =
  | "arrival"
  | "pickup"
  | "dispense"
  | "mistake"
  | "pantry"
  | "event_alert"
  | "walkout"
  | "counseling_ok";

let sharedAudioCtx: AudioContext | null = null;
let lastHoverTimeMs = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/** Jangan membuat AudioContext sebelum gestur pengguna (inisialisasi OS memblokir main thread ratusan ms). */
function existingAudioContext(): AudioContext | null {
  return typeof window === "undefined" ? null : sharedAudioCtx;
}

export function unlockWebAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const startPendingBgm = () => {
    if (!bgmShouldRun) return;
    if (bgmTimerId === null) {
      bgmNextNoteTime = ctx.currentTime + 0.06;
      bgmTimerId = window.setInterval(runBgmScheduler, 120);
    }
    runBgmScheduler();
  };
  if (ctx.state === "suspended") {
    void ctx.resume().then(startPendingBgm).catch(() => {});
  } else {
    startPendingBgm();
  }
}

function normalizeVol(volInput: number): number {
  // Mendukung skala 0..1 maupun persentase 0..100 dari store Pengaturan
  const v = volInput > 1 ? volInput / 100 : volInput;
  return Math.max(0, Math.min(1, v));
}

function playStepOsc(
  freqs: readonly number[],
  stepSec: number,
  type: OscillatorType,
  peakGain: number,
): void {
  if (peakGain <= 0.001) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }

  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;

  const totalDur = freqs.length * stepSec;
  freqs.forEach((hz, idx) => {
    osc.frequency.setValueAtTime(hz, t0 + idx * stepSec);
  });

  gain.gain.setValueAtTime(peakGain, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + totalDur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + totalDur + 0.015);
}

/**
 * Titik terpusat SFX & feedback UI pixel-art (GAME FEEL).
 */
export function playUiSfx(cue: UiSfxCue, sfxVolume = 85): void {
  const norm = normalizeVol(sfxVolume);
  if (norm <= 0.01) return;

  if (cue === "hover") {
    const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
    if (nowMs - lastHoverTimeMs < 55) return;
    lastHoverTimeMs = nowMs;
  }

  const base = Math.min(0.14, Math.max(0.008, norm * 0.11));

  switch (cue) {
    case "hover":
      playStepOsc([660], 0.025, "triangle", base * 0.35);
      break;
    case "click":
      playStepOsc([520, 780], 0.032, "square", base * 0.7);
      break;
    case "confirm":
      playStepOsc([523.25, 659.25, 880], 0.04, "square", base * 0.85);
      break;
    case "cancel":
      playStepOsc([440, 330], 0.038, "square", base * 0.65);
      break;
    case "panel_open":
      playStepOsc([392, 587.33], 0.036, "triangle", base * 0.65);
      break;
    case "panel_close":
      playStepOsc([523.25, 349.23], 0.036, "triangle", base * 0.6);
      break;
    case "error":
      playStepOsc([220, 174.61], 0.065, "sawtooth", base * 0.85);
      break;
    case "reward":
      playStepOsc([587.33, 783.99, 1046.5], 0.048, "square", base * 0.9);
      break;
  }
}

/**
 * Efek suara peristiwa gameplay di seluruh 5 unit farmasi.
 */
export function playGameSfx(cue: GameSfxCue, sfxVolumePercent = 85): void {
  const norm = normalizeVol(sfxVolumePercent);
  if (norm <= 0.01) return;
  const base = Math.min(0.15, Math.max(0.01, norm * 0.12));

  switch (cue) {
    case "arrival":
      playStepOsc([783.99, 659.25], 0.07, "triangle", base * 0.6);
      break;
    case "pickup":
      playStepOsc([493.88, 659.25], 0.035, "triangle", base * 0.65);
      break;
    case "dispense":
      playStepOsc([523.25, 659.25, 783.99, 1046.5], 0.045, "square", base * 0.85);
      break;
    case "counseling_ok":
      playStepOsc([659.25, 880, 1174.66], 0.045, "triangle", base * 0.85);
      break;
    case "mistake":
      playStepOsc([196, 155.56, 130.81], 0.06, "sawtooth", base * 0.85);
      break;
    case "pantry":
      playStepOsc([392, 493.88, 587.33, 783.99], 0.055, "triangle", base * 0.8);
      break;
    case "event_alert":
      playStepOsc([880, 659.25, 880], 0.055, "square", base * 0.75);
      break;
    case "walkout":
      playStepOsc([329.63, 261.63, 196], 0.065, "triangle", base * 0.75);
      break;
  }
}

// ============================================================================
// NADA DERING TELEPON PIXEL ("tring-tring, jeda") — trill dua nada square
// Dijadwalkan dengan lookahead pada AudioContext; dipanggil tiap frame oleh engine.
// ============================================================================
interface ScheduledRingNode {
  osc: OscillatorNode;
  gain: GainNode;
  endTime: number;
}

let ringActive = false;
let ringScheduledUntil = 0;
let ringNodes: ScheduledRingNode[] = [];

function scheduleRingBurst(
  ctx: AudioContext,
  start: number,
  peak: number,
): void {
  const R = PHONE_BALANCE.ring;
  const end = start + R.burstSeconds;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  let i = 0;
  for (let t = start; t < end; t += R.trillStepSeconds) {
    osc.frequency.setValueAtTime(i % 2 === 0 ? R.toneAHz : R.toneBHz, t);
    i += 1;
  }
  gain.gain.setValueAtTime(0.0005, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.012);
  gain.gain.setValueAtTime(peak, end - 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0008, end);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(end + 0.02);
  ringNodes.push({ osc, gain, endTime: end + 0.02 });
}

function stopPhoneRing(): void {
  const ctx = sharedAudioCtx;
  ringActive = false;
  if (!ctx) {
    ringNodes = [];
    return;
  }
  const now = ctx.currentTime;
  for (const node of ringNodes) {
    try {
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.setValueAtTime(0.0005, now);
      node.osc.stop(now + 0.01);
    } catch {
      // node sudah berhenti
    }
  }
  ringNodes = [];
}

/**
 * Menyalakan / mematikan nada dering berulang. Aman dipanggil setiap frame.
 * `sfxVolumePercent` sudah 0 bila dibisukan (M) sehingga dering langsung berhenti.
 */
export function syncPhoneRing(active: boolean, sfxVolumePercent: number): void {
  const norm = normalizeVol(sfxVolumePercent);
  if (!active || norm <= 0.01) {
    if (ringActive || ringNodes.length > 0) stopPhoneRing();
    return;
  }
  const ctx = existingAudioContext();
  if (!ctx) return;
  if (ctx.state !== "running") {
    // Diblokir browser sampai interaksi pertama; coba resume tanpa menjadwalkan nada
    void ctx.resume().catch(() => {});
    return;
  }

  const R = PHONE_BALANCE.ring;
  const cycle = 2 * R.burstSeconds + R.burstGapSeconds + R.pauseSeconds;
  if (!ringActive) {
    ringActive = true;
    ringScheduledUntil = ctx.currentTime + 0.02;
  }

  // Buang node yang sudah selesai
  if (ringNodes.length > 8) {
    const now = ctx.currentTime;
    ringNodes = ringNodes.filter((n) => n.endTime > now);
  }

  const peak = Math.min(0.12, R.peakGain * norm);
  while (ringScheduledUntil < ctx.currentTime + R.schedulerLookaheadSeconds) {
    const c0 = ringScheduledUntil;
    scheduleRingBurst(ctx, c0, peak);
    scheduleRingBurst(ctx, c0 + R.burstSeconds + R.burstGapSeconds, peak);
    ringScheduledUntil = c0 + cycle;
  }
}

// ============================================================================
// SYNTHESIZER MUSIK LATAR (BGM) CHIPTUNE HANGAT (~109 BPM, 32-step loop)
// Progresi orisinal Cmaj7 -> Am7 -> Fmaj7 -> G6 yang ringan untuk shift panjang
// ============================================================================
const BGM_STEP_SEC = 0.275;

const LEAD_NOTES_HZ: readonly (number | null)[] = [
  // Bar 1: Cmaj7
  523.25, null, 659.25, 783.99, 659.25, null, 587.33, null,
  // Bar 2: Am7
  440.0, null, 523.25, 659.25, 587.33, null, 523.25, null,
  // Bar 3: Fmaj7
  349.23, null, 440.0, 523.25, 659.25, null, 587.33, 523.25,
  // Bar 4: G6
  392.0, null, 493.88, 587.33, 523.25, null, 493.88, null,
];

const BASS_NOTES_HZ: readonly (number | null)[] = [
  130.81, null, null, null, 196.0, null, null, null,
  110.0, null, null, null, 164.81, null, null, null,
  174.61, null, null, null, 130.81, null, null, null,
  196.0, null, null, null, 146.83, null, 164.81, null,
];

let bgmTimerId: number | null = null;
let bgmStepIndex = 0;
let bgmNextNoteTime = 0;
let bgmTargetVol = 0.7;
let bgmShouldRun = false;

function scheduleBgmStep(ctx: AudioContext, stepIdx: number, when: number): void {
  if (bgmTargetVol <= 0.01) return;
  const master = Math.min(0.075, bgmTargetVol * 0.065);

  const leadHz = LEAD_NOTES_HZ[stepIdx % LEAD_NOTES_HZ.length];
  if (leadHz) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(leadHz, when);
    gain.gain.setValueAtTime(0.0005, when);
    gain.gain.linearRampToValueAtTime(master, when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + BGM_STEP_SEC * 0.92);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + BGM_STEP_SEC);
  }

  const bassHz = BASS_NOTES_HZ[stepIdx % BASS_NOTES_HZ.length];
  if (bassHz) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(bassHz, when);
    gain.gain.setValueAtTime(0.0005, when);
    gain.gain.linearRampToValueAtTime(master * 0.9, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + BGM_STEP_SEC * 1.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + BGM_STEP_SEC * 1.85);
  }
}

function runBgmScheduler(): void {
  if (!bgmShouldRun || bgmTargetVol <= 0.01) return;
  const ctx = existingAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const lookaheadSec = 0.35;
  if (bgmNextNoteTime < ctx.currentTime) {
    bgmNextNoteTime = ctx.currentTime + 0.05;
  }

  while (bgmNextNoteTime < ctx.currentTime + lookaheadSec) {
    scheduleBgmStep(ctx, bgmStepIndex, bgmNextNoteTime);
    bgmNextNoteTime += BGM_STEP_SEC;
    bgmStepIndex = (bgmStepIndex + 1) % LEAD_NOTES_HZ.length;
  }
}

export function syncBackgroundMusic(options: {
  active: boolean;
  musicVolumePercent: number;
}): void {
  if (typeof window === "undefined") return;
  bgmTargetVol = normalizeVol(options.musicVolumePercent);
  bgmShouldRun = options.active && bgmTargetVol > 0.01;

  if (!bgmShouldRun) {
    if (bgmTimerId !== null) {
      window.clearInterval(bgmTimerId);
      bgmTimerId = null;
    }
    return;
  }

  const ctx = existingAudioContext();
  if (!ctx) return;

  if (bgmTimerId === null) {
    bgmNextNoteTime = ctx.currentTime + 0.06;
    bgmTimerId = window.setInterval(runBgmScheduler, 120);
  }
}
