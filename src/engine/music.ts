export interface AudioTickInfo {
  currentNote: string;
}

interface ScoreEvent {
  beat: number;
  duration: number; // in beats, for smooth legato sustain
  name: string;
  freq: number;
  chord?: number[]; // optional warm pad chord frequencies
}

const NOTE_FREQ: Record<string, number> = {
  D3: 146.83,
  G3: 196.0,
  A3: 220.0,
  D4: 293.66,
  E4: 329.63,
  'F#4': 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  'C#5': 554.37,
  D5: 587.33,
  E5: 659.25,
  'F#5': 739.99,
  G5: 783.99,
  A5: 880.0,
  D6: 1174.66,
};

const CHORD_D = [NOTE_FREQ.D4, NOTE_FREQ['F#4'], NOTE_FREQ.A4];
const CHORD_G = [NOTE_FREQ.G3, NOTE_FREQ.B4, NOTE_FREQ.D5];
const CHORD_A = [NOTE_FREQ.A3, NOTE_FREQ.E4, NOTE_FREQ['C#5']];

// "Jingle Bells" chorus in D Major — smooth legato phrasing
const JINGLE_BELLS_SCORE: ScoreEvent[] = [
  // Bars 1-4 (t = 2.0s .. 8.7s)
  { beat: 0, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },
  { beat: 1, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 2, duration: 2.2, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 4, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },
  { beat: 5, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 6, duration: 2.2, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 8, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },
  { beat: 9, duration: 1.1, name: 'A5', freq: NOTE_FREQ.A5 },
  { beat: 10, duration: 1.6, name: 'D5', freq: NOTE_FREQ.D5 },
  { beat: 11.5, duration: 0.7, name: 'E5', freq: NOTE_FREQ.E5 },
  { beat: 12, duration: 4.0, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },

  // Bars 5-8 (t = 8.7s .. 15.4s)
  { beat: 16, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5, chord: CHORD_G },
  { beat: 17, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 18, duration: 1.6, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 19.5, duration: 0.7, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 20, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5, chord: CHORD_D },
  { beat: 21, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 22, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 23, duration: 0.7, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 23.5, duration: 0.7, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 24, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_A },
  { beat: 25, duration: 1.1, name: 'E5', freq: NOTE_FREQ.E5 },
  { beat: 26, duration: 1.1, name: 'E5', freq: NOTE_FREQ.E5 },
  { beat: 27, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 28, duration: 2.1, name: 'E5', freq: NOTE_FREQ.E5, chord: CHORD_A },
  { beat: 30, duration: 2.2, name: 'A5', freq: NOTE_FREQ.A5 },

  // Bars 9-12 (t = 15.4s .. 22.1s)
  { beat: 32, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },
  { beat: 33, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 34, duration: 2.2, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 36, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },
  { beat: 37, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 38, duration: 2.2, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 40, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },
  { beat: 41, duration: 1.1, name: 'A5', freq: NOTE_FREQ.A5 },
  { beat: 42, duration: 1.6, name: 'D5', freq: NOTE_FREQ.D5 },
  { beat: 43.5, duration: 0.7, name: 'E5', freq: NOTE_FREQ.E5 },
  { beat: 44, duration: 4.0, name: 'F#5', freq: NOTE_FREQ['F#5'], chord: CHORD_D },

  // Bars 13-16 (t = 22.1s .. 28.8s)
  { beat: 48, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5, chord: CHORD_G },
  { beat: 49, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 50, duration: 1.6, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 51.5, duration: 0.7, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 52, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5, chord: CHORD_D },
  { beat: 53, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 54, duration: 1.1, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 55, duration: 0.7, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 55.5, duration: 0.7, name: 'F#5', freq: NOTE_FREQ['F#5'] },
  { beat: 56, duration: 1.1, name: 'A5', freq: NOTE_FREQ.A5, chord: CHORD_A },
  { beat: 57, duration: 1.1, name: 'A5', freq: NOTE_FREQ.A5 },
  { beat: 58, duration: 1.1, name: 'G5', freq: NOTE_FREQ.G5 },
  { beat: 59, duration: 1.1, name: 'E5', freq: NOTE_FREQ.E5 },
  { beat: 60, duration: 4.2, name: 'D5', freq: NOTE_FREQ.D5, chord: CHORD_D },
];

const BEAT_DURATION = 0.40; // Calm, smooth 150 BPM feel across 2.0s .. 27.6s
const LOOKAHEAD_SEC = 0.14; // Sample-accurate Web Audio lookahead

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private fireGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = true;
  private started = false;
  private nextEventIdx = 0;
  private currentNote = '—';

  public isMuted(): boolean {
    return this.muted;
  }

  public isStarted(): boolean {
    return this.started;
  }

  public playInteraction(kind: 'fireplace' | 'window' | 'cat' | 'tree' | 'cocoa' | 'sparkle') {
    if (!this.ctx || this.muted) return;
    if (kind === 'fireplace') {
      this.triggerCrackle(2.0);
    } else if (kind === 'window') {
      this.musicBox(NOTE_FREQ.D6, 0.08, undefined, 1.6);
    } else if (kind === 'tree') {
      this.musicBox(NOTE_FREQ.A5, 0.09, undefined, 1.2);
      this.musicBox(NOTE_FREQ.D6, 0.07, this.ctx.currentTime + 0.12, 1.4);
    } else if (kind === 'cat') {
      this.musicBox(NOTE_FREQ['F#5'], 0.07, undefined, 1.0);
    } else {
      this.musicBox(NOTE_FREQ.E5, 0.06, undefined, 1.0);
    }
  }

  public async toggle(): Promise<boolean> {
    if (!this.ctx) {
      this.init();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.muted = !this.muted;
    this.started = true;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0 : 0.72, this.ctx.currentTime, 0.12);
    }
    return !this.muted;
  }

  private createReverbImpulse(ctx: AudioContext, seconds = 2.6, decay = 2.4): AudioBuffer {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // Gentle low-pass smoothing on the reverb tail for warm hall acoustics
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return impulse;
  }

  private init() {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();

    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    // Warm master low-pass to round off any harshness
    const warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 2600;
    warmFilter.connect(master);

    // Lush stereo hall reverb
    const convolver = ctx.createConvolver();
    convolver.buffer = this.createReverbImpulse(ctx, 2.6, 2.4);
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.42;
    convolver.connect(wetGain);
    wetGain.connect(warmFilter);

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.75;
    dryGain.connect(warmFilter);

    // Pre-generate 2s brown noise buffer for fireplace crackle & warm room tone
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = data[i];
      data[i] *= 2.5;
    }

    // Continuous warm hearth rumble
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = buf;
    fireSrc.loop = true;

    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 300;

    const fireGain = ctx.createGain();
    fireGain.gain.value = 0.0;

    fireSrc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(master);
    fireSrc.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.dryGain = dryGain;
    this.reverbNode = convolver;
    this.fireGain = fireGain;
    this.noiseBuffer = buf;
  }

  /**
   * Smooth, warm celesta / felt-bell voice scheduled at an exact AudioContext timestamp
   */
  public musicBox(freq: number, volume = 0.13, when?: number, sustainSec = 1.4) {
    if (!this.ctx || !this.dryGain || !this.reverbNode || this.muted) return;
    const start = when ?? this.ctx.currentTime;

    // Two slightly detuned pure sine voices for a warm chorus shimmer
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freq, start);
    oscB.frequency.setValueAtTime(freq, start);
    oscA.detune.setValueAtTime(-3.5, start);
    oscB.detune.setValueAtTime(3.5, start);

    // Soft octave shimmer
    const oscHarm = this.ctx.createOscillator();
    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2.0, start);

    const env = this.ctx.createGain();
    const attack = 0.032; // Smooth rounded attack (no sharp pixel click)
    const release = Math.max(0.9, sustainSec + 0.75);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(volume, start + attack);
    env.gain.exponentialRampToValueAtTime(volume * 0.45, start + sustainSec * 0.6);
    env.gain.exponentialRampToValueAtTime(0.0001, start + release);

    const harmEnv = this.ctx.createGain();
    harmEnv.gain.setValueAtTime(0.0001, start);
    harmEnv.gain.linearRampToValueAtTime(volume * 0.14, start + attack);
    harmEnv.gain.exponentialRampToValueAtTime(0.0001, start + release * 0.55);

    oscA.connect(env);
    oscB.connect(env);
    oscHarm.connect(harmEnv);
    harmEnv.connect(env);

    env.connect(this.dryGain);
    env.connect(this.reverbNode);

    oscA.start(start);
    oscB.start(start);
    oscHarm.start(start);
    oscA.stop(start + release + 0.05);
    oscB.stop(start + release + 0.05);
    oscHarm.stop(start + release * 0.6 + 0.05);
  }

  /**
   * Lush, slow-swelling background pad chord
   */
  private playWarmPad(freqs: number[], when: number, durationSec = 2.4) {
    if (!this.ctx || !this.reverbNode || !this.dryGain || this.muted) return;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, when);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(0.032, when + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);

      osc.connect(env);
      env.connect(this.dryGain);
      env.connect(this.reverbNode);

      osc.start(when);
      osc.stop(when + durationSec + 0.05);
    }
  }

  /**
   * Warm, jolly procedural "Ho! Ho! Ho!" voice using formant-filtered vocal bursts
   */
  public playHoHoHo() {
    if (!this.ctx || !this.dryGain || !this.reverbNode || this.muted) return;
    const now = this.ctx.currentTime;
    const bursts = [
      { offset: 0.0, pitchStart: 142, pitchEnd: 108 },
      { offset: 0.36, pitchStart: 136, pitchEnd: 102 },
      { offset: 0.72, pitchStart: 148, pitchEnd: 96 },
    ];

    for (const b of bursts) {
      const start = now + b.offset;
      const dur = 0.27;

      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(b.pitchStart, start);
      osc.frequency.exponentialRampToValueAtTime(b.pitchEnd, start + dur);

      // "Oh" vowel formant filter
      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(460, start);
      formant.Q.value = 3.2;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, start);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.24, start + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(formant);
      formant.connect(lp);
      lp.connect(env);
      env.connect(this.dryGain);
      env.connect(this.reverbNode);

      osc.start(start);
      osc.stop(start + dur + 0.04);

      // Soft breathy "H-" onset
      if (this.noiseBuffer) {
        const breath = this.ctx.createBufferSource();
        breath.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900;
        bp.Q.value = 1.5;
        const bGain = this.ctx.createGain();
        bGain.gain.setValueAtTime(0.0001, start);
        bGain.gain.linearRampToValueAtTime(0.07, start + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
        breath.connect(bp);
        bp.connect(bGain);
        bGain.connect(this.dryGain);
        breath.start(start, 0.2, 0.14);
      }
    }
  }

  private triggerCrackle(strength = 1.0) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1600 + Math.random() * 1800;
    hp.Q.value = 1.6;

    const gain = this.ctx.createGain();
    const peak = (0.03 + Math.random() * 0.04) * strength;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05 + Math.random() * 0.04);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);

    src.start(now, Math.random() * 1.5, 0.11);
  }

  public tick(params: {
    t: number;
    bulbsLit: number;
    fireIntensity: number;
    logPop: boolean;
    santaHoHo?: boolean;
  }): AudioTickInfo {
    const { t, fireIntensity, logPop, santaHoHo } = params;

    if (santaHoHo) {
      this.playHoHoHo();
    }

    if (t < 1.8) {
      this.nextEventIdx = 0;
      this.currentNote = '—';
    } else if (t >= 1.8 && t < 28.5) {
      // Skip past events if user unmuted mid-song
      if (this.nextEventIdx === 0 && t > 2.5) {
        while (
          this.nextEventIdx < JINGLE_BELLS_SCORE.length &&
          2.0 + JINGLE_BELLS_SCORE[this.nextEventIdx].beat * BEAT_DURATION < t - 0.1
        ) {
          this.nextEventIdx++;
        }
      }

      // Sample-accurate lookahead scheduling
      while (this.nextEventIdx < JINGLE_BELLS_SCORE.length) {
        const ev = JINGLE_BELLS_SCORE[this.nextEventIdx];
        const evTime = 2.0 + ev.beat * BEAT_DURATION;
        if (evTime > t + LOOKAHEAD_SEC) break;

        if (this.ctx) {
          const when = this.ctx.currentTime + Math.max(0, evTime - t);
          const vol = t > 23.5 ? 0.095 : 0.13;
          const sustainSec = ev.duration * BEAT_DURATION;
          this.musicBox(ev.freq, vol, when, sustainSec);
          if (ev.chord) {
            this.playWarmPad(ev.chord, when, Math.max(1.8, sustainSec * 1.6));
          }
        }
        this.currentNote = ev.name;
        this.nextEventIdx++;
      }
    } else {
      this.currentNote = '—';
    }

    // Fireplace room tone & crackle
    if (this.ctx && this.fireGain) {
      const targetFire = this.muted ? 0 : fireIntensity * 0.095;
      this.fireGain.gain.setTargetAtTime(targetFire, this.ctx.currentTime, 0.18);
    }

    if (!this.muted && fireIntensity > 0.25) {
      if (logPop) {
        this.triggerCrackle(1.6);
      } else if (Math.random() < 0.035 * fireIntensity) {
        this.triggerCrackle(0.65);
      }
    }

    return { currentNote: this.currentNote };
  }
}
