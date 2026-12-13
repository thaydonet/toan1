const SOUND_PREF_KEY = 'toan1:arena-sound:v1';

let sharedCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    return raw !== '0';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    /* ignore storage errors */
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !isSoundEnabled()) return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.14,
  delaySec = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playTick(): void {
  playTone(880, 0.06, 'triangle', 0.07);
}

export function playCorrect(combo = 1): void {
  const semitoneBoost = Math.min(10, Math.max(0, combo - 1));
  const baseFreq = 523.25 * Math.pow(2, semitoneBoost / 12);
  playTone(baseFreq, 0.14, 'sine', 0.13, 0);
  playTone(baseFreq * 1.25, 0.18, 'sine', 0.14, 0.08);
}

export function playWrong(): void {
  playTone(220, 0.16, 'triangle', 0.12, 0);
  playTone(175, 0.22, 'triangle', 0.11, 0.11);
}

export function playBuzzer(teamIndex = 0): void {
  const freqs = [440, 523.25, 587.33, 659.25, 698.46, 783.99];
  const base = freqs[Math.abs(teamIndex) % freqs.length] ?? 440;
  playTone(base, 0.16, 'square', 0.09, 0);
  playTone(base * 1.5, 0.2, 'triangle', 0.11, 0.06);
}

export function playMilestone(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.22, 'triangle', 0.13, idx * 0.08);
  });
}
