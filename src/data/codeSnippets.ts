import type { ActiveFunctionName } from '../engine/livingroom';

export interface CodeTab {
  id: 'livingroom.ts' | 'music.ts';
  label: string;
  lines: string[];
  functionRanges: Partial<Record<ActiveFunctionName, [number, number]>>; // 1-indexed inclusive
}

export const LIVINGROOM_CODE = `// livingroom.ts — 220x150 procedural LED matrix
const GRID_W = 220, GRID_H = 150, LOOP = 30.0;

export function story(t: number): StoryState {
  const phase = t % LOOP;
  if (phase < 2)  return { beat: 'darkness & snow', moonlight: 1.0 };
  if (phase < 9)  return { beat: 'the spark & fairy lights', spark: (phase - 2) / 7 };
  if (phase < 21) return { beat: 'the fire roars', fire: 1.38, warmth: 1.0 };
  if (phase < 27) return { beat: 'fading to embers', fade: (phase - 21) / 6 };
  return { beat: 'embers & moonlight', embers: 0.12 };
}

export function snow(dt: number, state: StoryState) {
  for (const flake of snowflakes) {
    flake.x += flake.vx * dt;
    flake.y = (flake.y + flake.vy * dt) % WINDOW_H;
    addPx(WINDOW_X + flake.x, WINDOW_Y + flake.y, 175, 200, 235);
  }
  drawStreetlamp(197, 42, 0.45);
}

export function spark(state: StoryState) {
  for (let i = 0; i < state.bulbsLit; i++) {
    const b = bulbs[i];
    const twinkle = 0.82 + 0.18 * Math.sin(state.t * 5.2 + i * 1.7);
    addGlow(b.x, b.y, 3.2, b.r, b.g, b.b, 0.24 * twinkle);
  }
  if (state.sparkProgress >= 0) {
    drawSparkTail(bulbs, state.sparkProgress, 6);
  }
}

export function flames(dt: number, state: StoryState) {
  for (let y = 72; y <= 102; y++) {
    const cx = 40 + Math.sin(state.t * 6.5 + y * 0.28) * 2.2;
    const heat = clamp((102 - y) / 30, 0, 1) * state.fireIntensity;
    addPx(cx, y, 255 * heat, 155 * heat, 36 * heat);
  }
  updateEmbers(dt, state.fireIntensity);
}

export function levels(state: StoryState) {
  const w = state.warmth * (0.85 + 0.15 * Math.sin(state.t * 8.1));
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const falloff = clamp(1 - dist(x, y, 40, 96) / 185, 0, 1);
      boostWarmth(x, y, falloff * w);
    }
  }
}

export function sheen(state: StoryState) {
  for (let y = 110; y < 146; y++) {
    const wave = 0.6 + 0.4 * Math.sin(y * 0.9 - state.t * 9.0);
    addPx(42, y, 240 * wave * state.fireIntensity, 118 * wave, 32);
  }
}

export function steam(dt: number, state: StoryState) {
  for (const wisp of steamParticles) {
    wisp.life = (wisp.life + dt * 0.45) % 1;
    const sx = 122 + Math.sin(state.t * 2.5 + wisp.phase) * 1.6;
    const sy = 94 - wisp.life * 13;
    addPx(sx, sy, 225 * state.steamStrength, 215, 210);
  }
}

export function cat(elapsed: number, state: StoryState) {
  const breath = Math.sin(elapsed * 1.4) > 0.25 ? -1 : 0;
  const earFlick = elapsed < earFlickUntil ? 1 : 0;
  drawTabbyBody(64, 127 + breath);
  drawTabbyEar(57, 123 - earFlick);
}

export function dots(elapsed: number, gl: WebGL2RenderingContext) {
  // Soft round LED dot mask + additive bloom + film grain
  const d = length(fract(vUv * uGrid) - 0.5);
  const dotMask = smoothstep(0.49, 0.25, d);
  fragColor = vec4(col * dotMask + bloom + grain(uTime), 1.0);
}`;

export const MUSIC_CODE = `// music.ts — procedural Web Audio "Jingle Bells" & hearth
const JINGLE_BELLS = ['F#5', 'F#5', 'F#5', 'F#5', 'F#5', 'F#5', 'F#5', 'A5', 'D5', 'E5', 'F#5'];

export function musicBox(freq: number, volume = 0.14) {
  const now = ctx.currentTime;
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sine';
  osc2.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2.0, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

  osc1.connect(gain);
  gain.connect(masterDelayBus);
  osc1.start(now);
  osc1.stop(now + 1.2);
}

export function hearthCrackle(fireIntensity: number, logPop: boolean) {
  fireGain.gain.setTargetAtTime(fireIntensity * 0.11, ctx.currentTime, 0.15);
  if (logPop || Math.random() < 0.045 * fireIntensity) {
    triggerFilteredNoiseBurst(1800 + Math.random() * 2400);
  }
}`;

export const CODE_TABS: CodeTab[] = [
  {
    id: 'livingroom.ts',
    label: 'livingroom.ts',
    lines: LIVINGROOM_CODE.split('\n'),
    functionRanges: {
      'story()': [4, 11],
      'snow()': [13, 20],
      'spark()': [22, 31],
      'flames()': [33, 41],
      'levels()': [43, 52],
      'sheen()': [54, 60],
      'steam()': [62, 70],
      'cat()': [72, 78],
      'dots()': [80, 86],
    },
  },
  {
    id: 'music.ts',
    label: 'music.ts',
    lines: MUSIC_CODE.split('\n'),
    functionRanges: {
      'musicBox()': [4, 21],
    },
  },
];
