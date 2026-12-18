/**
 * The close-the-water alarm: three short beeps, repeated until the operator
 * answers, plus a buzz where the phone can vibrate. The audio context is made
 * when the operator presses Start, because browsers only allow sound after a tap.
 */
let context: AudioContext | null = null;

export function primeAlarm(): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  context ??= new AudioContext();
  void context.resume();
}

function beeps(ctx: AudioContext): void {
  const now = ctx.currentTime;
  for (let i = 0; i < 3; i += 1) {
    const at = now + i * 0.32;
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    tone.connect(gain).connect(ctx.destination);
    tone.start(at);
    tone.stop(at + 0.25);
  }
}

/** Start the alarm. Returns a function that stops it. */
export function soundAlarm(): () => void {
  const ctx = context;
  if (ctx) void ctx.resume();
  const ring = () => {
    if (ctx) beeps(ctx);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate([300, 150, 300]);
  };
  ring();
  const id = window.setInterval(ring, 2500);
  return () => {
    window.clearInterval(id);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(0);
  };
}

/** Keep the screen awake while the water runs, where the browser allows it. */
export async function holdScreenAwake(): Promise<() => void> {
  try {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      const lock = await navigator.wakeLock.request('screen');
      return () => void lock.release().catch(() => undefined);
    }
  } catch {
    // Low battery or a background tab: the timer still works from the start time.
  }
  return () => undefined;
}
