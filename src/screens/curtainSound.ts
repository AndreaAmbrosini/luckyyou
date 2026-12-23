// The curtain's sound: a snare roll that builds and quickens while it is
// closed, and a cymbal as it parts, made with Web Audio from noise and tones
// like the shows' sounds (decision 0022).

export interface DrumRoll {
  /** The curtain parts: the roll stops and the cymbal is hit. */
  crash(): void;
  /** Cuts off whatever still sounds, and closes the audio output. */
  stop(): void;
}

const SILENT: DrumRoll = { crash: () => undefined, stop: () => undefined };

/** Seconds between the roll's strokes, as it starts and by its end. */
const SLOWEST = 0.085;
const FASTEST = 0.036;
/** How loud a stroke is, as the roll starts and by its end. */
const SOFTEST = 0.1;
const LOUDEST = 0.55;
/** The roll goes on a little past its end, in case the curtain is late. */
const SPARE = 0.25;
/** The cymbal's harmonics, struck metal rather than a chord. */
const METAL = [317, 465, 540, 803, 1187, 1571];

/**
 * Starts a roll that is loudest `seconds` from now. While muted it opens no
 * audio output, and does nothing.
 */
export function rollDrums({ muted, seconds }: { muted: boolean; seconds: number }): DrumRoll {
  if (muted || typeof AudioContext === 'undefined') return SILENT;
  let context: AudioContext | null = null;
  let roll: GainNode | null = null;
  let hiss: AudioBuffer | null = null;
  const asked = performance.now();
  try {
    context = new AudioContext();
    // Safari can hand one back suspended, and it plays nothing until resumed.
    if (context.state === 'suspended') context.resume().catch(() => undefined);
    hiss = noise(context);
    roll = context.createGain();
    roll.gain.setValueAtTime(1, context.currentTime);
    roll.connect(context.destination);
    const starts = context.currentTime + 0.02;
    // Less what it took to get here, so the roll still peaks as the curtain parts.
    const lasts = Math.max(0.1, seconds - (performance.now() - asked) / 1000);
    let hand = 0;
    for (let at = 0; at < lasts + SPARE; hand++) {
      const along = Math.min(1, at / lasts);
      // The hands differ a little, or it sounds like a machine.
      const level = SOFTEST * (LOUDEST / SOFTEST) ** along * (hand % 2 ? 0.86 : 1);
      stroke(context, roll, hiss, starts + at, level, hand % 2 ? 196 : 185);
      at += SLOWEST * (FASTEST / SLOWEST) ** along;
    }
  } catch {
    // A roll that can't play never holds up the curtain.
  }

  return {
    crash() {
      if (!context || !roll || !hiss) return;
      try {
        const now = context.currentTime;
        roll.gain.setValueAtTime(1, now);
        roll.gain.linearRampToValueAtTime(0, now + 0.03);
        cymbal(context, hiss, now);
      } catch {
        // Nor its parting.
      }
    },
    stop() {
      void context?.close();
      context = null;
    },
  };
}

/** One second of white noise, which every stroke and the cymbal play a part of. */
function noise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/** One stick on the snare: the wires' rattle over the skin's short thud. */
function stroke(
  context: AudioContext,
  out: AudioNode,
  hiss: AudioBuffer,
  when: number,
  level: number,
  pitch: number,
) {
  const wires = context.createBufferSource();
  wires.buffer = hiss;
  wires
    .connect(filter(context, 'bandpass', 2600, 0.7))
    .connect(fade(context, when, level, 0.09))
    .connect(out);
  // Each from another place in the noise, so no two strokes match.
  wires.start(when, Math.random() * 0.8, 0.12);

  const skin = context.createOscillator();
  skin.type = 'triangle';
  skin.frequency.setValueAtTime(pitch, when);
  skin.connect(fade(context, when, level * 0.45, 0.06)).connect(out);
  skin.start(when);
  skin.stop(when + 0.1);
}

/** A crash that has rung out by the time the curtain is gone, over a bass drum. */
function cymbal(context: AudioContext, hiss: AudioBuffer, when: number) {
  const crash = context.createBufferSource();
  crash.buffer = hiss;
  crash
    .connect(filter(context, 'highpass', 4200, 0.5))
    .connect(fade(context, when, 0.28, 0.85))
    .connect(context.destination);
  crash.start(when);
  crash.stop(when + 0.9);

  const ring = filter(context, 'highpass', 3000, 0.5);
  ring.connect(fade(context, when, 0.05, 0.7)).connect(context.destination);
  for (const pitch of METAL) {
    const bar = context.createOscillator();
    bar.type = 'square';
    bar.frequency.setValueAtTime(pitch, when);
    bar.connect(ring);
    bar.start(when);
    bar.stop(when + 0.8);
  }

  const bass = context.createOscillator();
  bass.type = 'sine';
  bass.frequency.setValueAtTime(120, when);
  bass.frequency.exponentialRampToValueAtTime(48, when + 0.15);
  bass.connect(fade(context, when, 0.36, 0.3)).connect(context.destination);
  bass.start(when);
  bass.stop(when + 0.35);
}

function filter(context: AudioContext, type: BiquadFilterType, hz: number, q: number) {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.setValueAtTime(hz, context.currentTime);
  node.Q.setValueAtTime(q, context.currentTime);
  return node;
}

/** A gain that jumps to `level` at `when` and dies away over `seconds`. */
function fade(context: AudioContext, when: number, level: number, seconds: number) {
  const node = context.createGain();
  node.gain.setValueAtTime(0, context.currentTime);
  node.gain.setValueAtTime(level, when);
  node.gain.exponentialRampToValueAtTime(0.001, when + seconds);
  return node;
}
