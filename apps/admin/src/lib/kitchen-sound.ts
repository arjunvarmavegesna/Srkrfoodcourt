'use client';

/**
 * Tiny Web Audio chime for new-order alerts — no asset file needed.
 * Must be unlocked by a user gesture first (browser autoplay policy);
 * call ensureAudio() from a click handler (e.g. the "sound on" toggle).
 */
let ctx: AudioContext | null = null;

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext };

export function ensureAudio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Pleasant two-note "ding-dong" to announce a new order. */
export function playNewOrderChime(): void {
  const audio = ensureAudio();
  if (!audio) return;

  const now = audio.currentTime;
  const notes = [
    { freq: 880, start: 0, dur: 0.18 },
    { freq: 1318.5, start: 0.16, dur: 0.32 },
  ];

  for (const note of notes) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = note.freq;
    gain.gain.setValueAtTime(0.0001, now + note.start);
    gain.gain.exponentialRampToValueAtTime(0.25, now + note.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(now + note.start);
    osc.stop(now + note.start + note.dur + 0.02);
  }
}
