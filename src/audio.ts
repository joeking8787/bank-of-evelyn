export type SoundKind = 'tap' | 'add' | 'milestone' | 'sub' | 'undo' | 'error';

let audioCtx: AudioContext | null = null;

function ensureAudio(soundOn: boolean): AudioContext | null {
  if (!soundOn) return null;
  try {
    if (!audioCtx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  soundOn: boolean,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainVal = 0.13
): void {
  const ctx = ensureAudio(soundOn);
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

export function playSound(soundOn: boolean, kind: SoundKind): void {
  if (!soundOn) return;
  if (kind === 'tap') {
    playTone(soundOn, 660, 0, 0.09, 'sine', 0.08);
  } else if (kind === 'add') {
    playTone(soundOn, 587.33, 0, 0.22, 'triangle', 0.12);
    playTone(soundOn, 880, 0.08, 0.28, 'sine', 0.14);
    playTone(soundOn, 1174.66, 0.16, 0.34, 'sine', 0.1);
  } else if (kind === 'milestone') {
    playTone(soundOn, 523.25, 0, 0.22, 'triangle', 0.12);
    playTone(soundOn, 659.25, 0.08, 0.22, 'triangle', 0.12);
    playTone(soundOn, 783.99, 0.16, 0.26, 'triangle', 0.12);
    playTone(soundOn, 1046.5, 0.25, 0.52, 'sine', 0.15);
  } else if (kind === 'sub') {
    playTone(soundOn, 440, 0, 0.16, 'sine', 0.1);
    playTone(soundOn, 349.23, 0.09, 0.22, 'sine', 0.09);
  } else if (kind === 'undo') {
    playTone(soundOn, 520, 0, 0.11, 'triangle', 0.08);
    playTone(soundOn, 390, 0.07, 0.13, 'triangle', 0.07);
  } else if (kind === 'error') {
    playTone(soundOn, 230, 0, 0.14, 'triangle', 0.09);
    playTone(soundOn, 190, 0.1, 0.15, 'triangle', 0.08);
  }
}
