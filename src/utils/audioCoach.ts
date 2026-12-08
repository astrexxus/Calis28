// Lightweight Web Audio API & SpeechSynthesis coach utility (works 100% offline)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, startTimeOffset = 0, type: OscillatorType = 'sine', gainValue = 0.14) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startTimeOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCountdownTick() {
  playTone(660, 0.09, 0, 'triangle', 0.12);
}

export function playWorkStartCue() {
  playTone(523.25, 0.12, 0, 'triangle', 0.15);
  playTone(783.99, 0.22, 0.11, 'triangle', 0.18);
}

export function playRestCue() {
  playTone(587.33, 0.12, 0, 'sine', 0.12);
  playTone(440, 0.24, 0.11, 'sine', 0.14);
}

export function playWorkoutCompleteCue() {
  playTone(523.25, 0.18, 0, 'triangle', 0.16);
  playTone(659.25, 0.18, 0.12, 'triangle', 0.16);
  playTone(783.99, 0.22, 0.24, 'triangle', 0.16);
  playTone(1046.5, 0.45, 0.36, 'triangle', 0.18);
}

export function speakCoachPhrase(phrase: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    utterance.volume = 0.85;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}
