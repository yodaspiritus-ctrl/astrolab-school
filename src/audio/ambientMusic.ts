import { mulberry32 } from '../domain/random';

/**
 * A small generative ambient soundtrack. All sound is synthesized in the
 * browser with the Web Audio API, so the app ships no audio files, needs no
 * network requests, and loops indefinitely without a seam.
 *
 * The harmony is deliberately quiet and slow: warm D-major pad voicings,
 * a low drone, soft "air", and sparse high bells through a gentle delay.
 */

export interface AmbientChord {
  /** Short label used in documentation and tests. */
  name: string;
  /** Frequencies in Hz, ordered from low to high voices. */
  notes: readonly number[];
  /** Per-voice gain before the shared pad filtering and master level. */
  levels: readonly number[];
}

export const AMBIENT_CHORD_SECONDS = 18;
export const AMBIENT_PAD_ATTACK_SECONDS = 5.5;
export const AMBIENT_PAD_RELEASE_SECONDS = 7;
export const AMBIENT_FADE_IN_SECONDS = 2.4;
export const AMBIENT_FADE_OUT_SECONDS = 0.9;
export const AMBIENT_MASTER_VOLUME = 0.5;
export const AMBIENT_LOOKAHEAD_SECONDS = 1.5;

/** D major: Dmaj9 → Bm(add9) → Gmaj7 → Asus2, all diatonic and warm. */
export const AMBIENT_CHORDS: readonly AmbientChord[] = [
  {
    name: 'Dmaj9',
    notes: [146.83, 220.0, 329.63, 369.99, 554.37],
    levels: [0.05, 0.045, 0.032, 0.036, 0.022],
  },
  {
    name: 'Bm(add9)',
    notes: [123.47, 185.0, 293.66, 440.0, 554.37],
    levels: [0.05, 0.043, 0.033, 0.03, 0.022],
  },
  {
    name: 'Gmaj7',
    notes: [98.0, 146.83, 246.94, 369.99, 440.0],
    levels: [0.052, 0.044, 0.034, 0.033, 0.026],
  },
  {
    name: 'Asus2',
    notes: [110.0, 164.81, 246.94, 277.18, 329.63],
    levels: [0.05, 0.044, 0.036, 0.032, 0.03],
  },
];

/** D major pentatonic sparkles in a soft upper register. */
export const AMBIENT_SPARKLE_NOTES: readonly number[] = [
  587.33, 659.25, 739.99, 880.0, 987.77, 1174.66,
];

const DRONE_NOTES: ReadonlyArray<readonly [number, number]> = [
  [73.42, 0.6],
  [110.0, 0.35],
  [146.83, 0.18],
];

const PAD_PAN: readonly number[] = [-0.45, 0.35, -0.25, 0.45, 0.1];

interface AudioGraph {
  context: AudioContext;
  master: GainNode;
  padFilter: BiquadFilterNode;
  delay: DelayNode;
  sources: AudioScheduledSourceNode[];
}

type AudioContextConstructor = new (contextOptions?: AudioContextOptions) => AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const fallback = window as Window & { webkitAudioContext?: AudioContextConstructor };
  return window.AudioContext ?? fallback.webkitAudioContext ?? null;
}

function safeCloseContext(context: AudioContext): void {
  if (context.state !== 'closed') {
    void context.close().catch(() => undefined);
  }
}

/**
 * Owns one optional ambient soundtrack. Browsers only allow sound to start
 * after a user gesture, so the caller must invoke `start()` from a click or
 * keyboard activation; there is no autoplay.
 */
export class AmbientMusic {
  private graph: AudioGraph | null = null;
  private timer: number | null = null;
  private chordIndex = 0;
  private nextChordTime = 0;
  private nextSparkleTime = 0;
  private random = mulberry32(0xa57a);
  private running = false;
  private fadeToken = 0;

  get isPlaying(): boolean {
    return this.running;
  }

  /** Useful for diagnostics and tests: 'running', 'suspended', 'closed'… */
  get audioState(): string {
    return this.graph?.context.state ?? 'closed';
  }

  async start(): Promise<void> {
    if (this.running) return;
    this.fadeToken += 1;
    try {
      if (!this.graph) this.graph = this.buildGraph();
      const graph = this.graph;
      if (graph.context.state !== 'running') {
        await graph.context.resume();
      }
      const now = graph.context.currentTime;
      const gain = graph.master.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.max(gain.value, 0.0001), now);
      gain.exponentialRampToValueAtTime(
        AMBIENT_MASTER_VOLUME,
        now + AMBIENT_FADE_IN_SECONDS,
      );
      this.running = true;
      this.chordIndex = 0;
      this.random = mulberry32(0xa57a);
      this.nextChordTime = now + 0.2;
      this.nextSparkleTime = now + 2.8;
      this.schedule();
      if (this.timer !== null) window.clearInterval(this.timer);
      this.timer = window.setInterval(() => this.schedule(), 300);
    } catch (error) {
      this.running = false;
      this.destroyGraph();
      throw error;
    }
  }

  /** Fade out gently, then release the audio context after the fade. */
  stop(): void {
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    const graph = this.graph;
    if (!graph) return;
    const context = graph.context;
    const now = context.currentTime;
    const gain = graph.master.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(Math.max(gain.value, 0.0001), now);
    gain.exponentialRampToValueAtTime(0.0001, now + AMBIENT_FADE_OUT_SECONDS);
    const token = ++this.fadeToken;
    window.setTimeout(
      () => {
        if (this.running || token !== this.fadeToken) return;
        this.destroyGraph();
      },
      Math.round((AMBIENT_FADE_OUT_SECONDS + 0.15) * 1000),
    );
  }

  private destroyGraph(): void {
    const graph = this.graph;
    if (!graph) return;
    this.graph = null;
    for (const source of graph.sources) {
      try {
        source.stop();
      } catch {
        // Already stopped or closed; nothing to release.
      }
    }
    for (const node of graph.sources) {
      try {
        node.disconnect();
      } catch {
        // Already disconnected.
      }
    }
    safeCloseContext(graph.context);
  }

  private buildGraph(): AudioGraph {
    const Constructor = getAudioContextConstructor();
    if (!Constructor) {
      throw new Error('Web Audio is not supported in this browser');
    }
    const context = new Constructor({ latencyHint: 'playback' });
    const master = context.createGain();
    master.gain.value = 0.0001;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -22;
    compressor.knee.value = 24;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.25;
    compressor.release.value = 1.2;
    master.connect(compressor);
    compressor.connect(context.destination);

    const padFilter = context.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1500;
    padFilter.Q.value = 0.4;
    padFilter.connect(master);

    const delay = context.createDelay(1);
    delay.delayTime.value = 0.48;
    const feedbackFilter = context.createBiquadFilter();
    feedbackFilter.type = 'lowpass';
    feedbackFilter.frequency.value = 2200;
    const feedback = context.createGain();
    feedback.gain.value = 0.34;
    const wet = context.createGain();
    wet.gain.value = 0.28;
    delay.connect(feedbackFilter);
    feedbackFilter.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(master);

    const graph: AudioGraph = {
      context,
      master,
      padFilter,
      delay,
      sources: [],
    };
    this.startDrone(graph);
    this.startAir(graph);
    return graph;
  }

  private startDrone(graph: AudioGraph): void {
    const { context, master } = graph;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.6;
    const droneGain = context.createGain();
    droneGain.gain.value = 0.055;
    filter.connect(droneGain);
    droneGain.connect(master);
    for (const [frequency, level] of DRONE_NOTES) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.value = level;
      oscillator.connect(voiceGain);
      voiceGain.connect(filter);
      oscillator.start();
      graph.sources.push(oscillator);
    }
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.035;
    const depth = context.createGain();
    depth.gain.value = 0.014;
    lfo.connect(depth);
    depth.connect(droneGain.gain);
    lfo.start();
    graph.sources.push(lfo);
  }

  private startAir(graph: AudioGraph): void {
    const { context, master } = graph;
    // Soft brown noise, heavily low-passed, gives the pads a little "space".
    const length = Math.floor(context.sampleRate * 4);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[index] = last * 3.2;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.5;
    const gain = context.createGain();
    gain.gain.value = 0.014;
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.06;
    const depth = context.createGain();
    depth.gain.value = 0.004;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    lfo.connect(depth);
    depth.connect(gain.gain);
    source.start();
    lfo.start();
    graph.sources.push(source, lfo);
  }

  private schedule(): void {
    const graph = this.graph;
    if (!graph || !this.running) return;
    const now = graph.context.currentTime;
    const horizon = now + AMBIENT_LOOKAHEAD_SECONDS;
    // After a throttled background tab resumes, continue with a fresh chord
    // rather than trying to backfill events that can no longer be heard.
    if (this.nextChordTime < now - 0.5) this.nextChordTime = now + 0.15;
    while (this.nextChordTime < horizon) {
      const chord = AMBIENT_CHORDS[this.chordIndex % AMBIENT_CHORDS.length];
      if (chord) this.scheduleChord(chord, this.nextChordTime, graph);
      this.nextChordTime += AMBIENT_CHORD_SECONDS;
      this.chordIndex += 1;
    }
    if (this.nextSparkleTime < now - 0.5) this.nextSparkleTime = now + 1.6;
    while (this.nextSparkleTime < horizon) {
      this.scheduleSparkle(this.nextSparkleTime, graph);
      this.nextSparkleTime += 3.6 + this.random() * 3.2;
    }
  }

  private scheduleChord(chord: AmbientChord, startTime: number, graph: AudioGraph): void {
    const { context } = graph;
    const holdUntil = startTime + AMBIENT_CHORD_SECONDS;
    const endTime = holdUntil + AMBIENT_PAD_RELEASE_SECONDS;
    chord.notes.forEach((frequency, index) => {
      const level = chord.levels[index] ?? 0.03;
      const pan = PAD_PAN[index % PAD_PAN.length] ?? 0;
      const panner = context.createStereoPanner();
      panner.pan.value = pan;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, startTime);
      envelope.gain.linearRampToValueAtTime(
        level,
        startTime + AMBIENT_PAD_ATTACK_SECONDS,
      );
      envelope.gain.setValueAtTime(level, holdUntil - 1);
      envelope.gain.linearRampToValueAtTime(0, endTime);
      envelope.connect(panner);
      panner.connect(graph.padFilter);

      const main = context.createOscillator();
      main.type = 'sine';
      main.frequency.value = frequency;
      main.detune.value = -3 + index * 1.5;
      const mainGain = context.createGain();
      mainGain.gain.value = 0.8;
      main.connect(mainGain);
      mainGain.connect(envelope);

      const warm = context.createOscillator();
      warm.type = 'triangle';
      warm.frequency.value = frequency;
      warm.detune.value = 4;
      const warmGain = context.createGain();
      warmGain.gain.value = 0.12;
      warm.connect(warmGain);
      warmGain.connect(envelope);

      main.start(startTime);
      warm.start(startTime);
      main.stop(endTime + 0.2);
      warm.stop(endTime + 0.2);
      graph.sources.push(main, warm);
      main.addEventListener('ended', () => {
        graph.sources = graph.sources.filter(
          (source) => source !== main && source !== warm,
        );
        main.disconnect();
        warm.disconnect();
        mainGain.disconnect();
        warmGain.disconnect();
        envelope.disconnect();
        panner.disconnect();
      });
    });
  }

  private scheduleSparkle(startTime: number, graph: AudioGraph): void {
    const { context } = graph;
    const frequency =
      AMBIENT_SPARKLE_NOTES[
        Math.floor(this.random() * AMBIENT_SPARKLE_NOTES.length)
      ] ?? 880;
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, startTime);
    envelope.gain.linearRampToValueAtTime(0.05, startTime + 0.12);
    envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 3.2);
    const panner = context.createStereoPanner();
    panner.pan.value = (this.random() * 2 - 1) * 0.6;
    envelope.connect(panner);
    panner.connect(graph.master);
    panner.connect(graph.delay);

    const bell = context.createOscillator();
    bell.type = 'sine';
    bell.frequency.value = frequency;
    const overtone = context.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = frequency * 2;
    const overtoneGain = context.createGain();
    overtoneGain.gain.value = 0.12;
    bell.connect(envelope);
    overtone.connect(overtoneGain);
    overtoneGain.connect(envelope);

    bell.start(startTime);
    overtone.start(startTime);
    bell.stop(startTime + 3.4);
    overtone.stop(startTime + 3.4);
    graph.sources.push(bell, overtone);
    bell.addEventListener('ended', () => {
      graph.sources = graph.sources.filter(
        (source) => source !== bell && source !== overtone,
      );
      bell.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
      envelope.disconnect();
      panner.disconnect();
    });
  }
}
