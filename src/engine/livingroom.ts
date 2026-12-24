export const GRID_W = 220;
export const GRID_H = 150;
export const LOOP_DURATION = 30.0;
export const TOTAL_BULBS = 88;

export type ActiveFunctionName =
  | 'story()'
  | 'snow()'
  | 'spark()'
  | 'flames()'
  | 'levels()'
  | 'sheen()'
  | 'steam()'
  | 'cat()'
  | 'musicBox()'
  | 'dots()';

export interface StoryState {
  t: number;
  beat: string;
  activeFn: ActiveFunctionName;
  moonlight: number;
  warmth: number;
  fireIntensity: number;
  emberGlow: number;
  sparkProgress: number; // -1 when inactive, 0..1 when zipping
  bulbsLit: number; // 0..88
  bulbBrightness: number; // 0..1
  starGlow: number; // 0..1
  steamStrength: number; // 0..1
  snowCount: number;
  logPop: boolean;
  santaHoHo: boolean;
  messageVisible: boolean;
}

interface Bulb {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
}

interface Snowflake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface SteamParticle {
  x: number;
  y: number;
  phase: number;
  speed: number;
  life: number;
}

// Deterministic pseudo-random helper
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Build the 88 fairy lights along mantel -> tree -> window
function createFairyBulbs(): Bulb[] {
  const bulbs: Bulb[] = [];
  const palette: [number, number, number][] = [
    [255, 210, 115], // warm gold
    [255, 130, 85],  // warm amber
    [255, 78, 92],   // ruby red
    [95, 230, 150],  // emerald
    [135, 210, 255], // ice blue
    [255, 240, 200], // warm white
  ];

  const pushBulb = (x: number, y: number, idx: number) => {
    const c = palette[idx % palette.length];
    bulbs.push({ x: Math.round(x), y: Math.round(y), r: c[0], g: c[1], b: c[2] });
  };

  // 1. Mantel garland (24 bulbs: 0..23)
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    const x = lerp(11, 69, u);
    const sag = Math.sin(u * Math.PI * 3) * 2.4;
    const y = 45 + Math.abs(sag);
    pushBulb(x, y, i);
  }

  // 2. Christmas tree spiral (40 bulbs: 24..63)
  for (let i = 0; i < 40; i++) {
    const u = i / 39;
    const y = lerp(99, 34, u);
    const radius = lerp(21, 3, u);
    const angle = u * Math.PI * 7.2;
    const x = 134 + Math.sin(angle) * radius;
    pushBulb(x, y + Math.cos(angle) * 1.4, 24 + i);
  }

  // 3. Window frame garland (24 bulbs: 64..87)
  for (let i = 0; i < 24; i++) {
    const u = i / 23;
    let x = 162;
    let y = 22;
    if (u < 0.34) {
      const s = u / 0.34;
      x = lerp(159, 210, s);
      y = 19 + Math.sin(s * Math.PI) * 2.5;
    } else if (u < 0.67) {
      const s = (u - 0.34) / 0.33;
      x = 210;
      y = lerp(19, 77, s);
    } else {
      const s = (u - 0.67) / 0.33;
      x = lerp(210, 159, s);
      y = 77;
    }
    pushBulb(x, y, 64 + i);
  }

  return bulbs;
}

export class LivingRoomEngine {
  private buf = new Float32Array(GRID_W * GRID_H * 3);
  private rgba = new Uint8Array(GRID_W * GRID_H * 4);
  private bulbs = createFairyBulbs();
  private snowflakes: Snowflake[] = [];
  private embers: Ember[] = [];
  private steamParticles: SteamParticle[] = [];
  private lastLogPopTime = -10;
  private lastHoHoTime = -10;
  private earFlickUntil = -1;
  private lastElapsed = 0;
  private shootingStarStart = -10;
  private catHeartUntil = -1;
  private treeRippleStart = -10;
  private extraFireUntil = -1;
  private extraSteamUntil = -1;

  // WebGL2 state
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private tex: WebGLTexture | null = null;
  private uTimeLoc: WebGLUniformLocation | null = null;
  private uResLoc: WebGLUniformLocation | null = null;
  private uGridLoc: WebGLUniformLocation | null = null;
  private vao: WebGLVertexArrayObject | null = null;

  // Fallback 2D canvas
  private offscreen: HTMLCanvasElement | null = null;
  private offCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    // Initialize 162 snowflakes
    for (let i = 0; i < 162; i++) {
      this.snowflakes.push({
        x: hash(i * 3.1) * 48,
        y: hash(i * 7.3) * 54,
        vx: -2.2 - hash(i * 1.9) * 3.5,
        vy: 6.5 + hash(i * 5.7) * 9.0,
        size: hash(i * 11.3) > 0.8 ? 2 : 1,
        alpha: 0.4 + hash(i * 13.7) * 0.6,
      });
    }

    // Initialize embers
    for (let i = 0; i < 24; i++) {
      this.embers.push({
        x: 32 + hash(i * 2.1) * 16,
        y: 98,
        vx: (hash(i * 4.7) - 0.5) * 6,
        vy: -14 - hash(i * 6.3) * 18,
        life: hash(i * 9.1),
        maxLife: 0.8 + hash(i * 3.9) * 1.1,
      });
    }

    // Initialize cocoa steam particles
    for (let i = 0; i < 12; i++) {
      this.steamParticles.push({
        x: 122 + (hash(i * 5.1) - 0.5) * 3,
        y: 95,
        phase: hash(i * 8.3) * Math.PI * 2,
        speed: 6 + hash(i * 2.9) * 4,
        life: hash(i * 1.7),
      });
    }
  }

  /**
   * Central 30-second story choreography
   */
  public story(elapsedSeconds: number): StoryState {
    const t = ((elapsedSeconds % LOOP_DURATION) + LOOP_DURATION) % LOOP_DURATION;

    let beat = 'darkness & snow';
    let activeFn: ActiveFunctionName = 'story()';
    let moonlight = 1.0;
    let warmth = 0.0;
    let fireIntensity = 0.0;
    let emberGlow = 0.08;
    let sparkProgress = -1;
    let bulbsLit = 0;
    let bulbBrightness = 1.0;
    let starGlow = 0.0;
    let steamStrength = 0.0;
    let logPop = false;
    let santaHoHo = false;

    if (t < 2.0) {
      // 0-2s: Darkness & Snow
      beat = 'darkness & snow';
      activeFn = t < 0.8 ? 'story()' : 'snow()';
      moonlight = 1.0;
      emberGlow = 0.06 + 0.02 * Math.sin(t * 2.0);
    } else if (t < 9.0) {
      // 2-9s: The Spark & Fairy Lights
      beat = 'the spark & fairy lights';
      sparkProgress = (t - 2.0) / 7.0;
      bulbsLit = Math.min(TOTAL_BULBS, Math.floor(sparkProgress * TOTAL_BULBS) + 1);
      starGlow = smoothstep(0.55, 0.72, sparkProgress);
      warmth = smoothstep(2.0, 9.0, t) * 0.28;
      moonlight = lerp(1.0, 0.65, smoothstep(2.0, 9.0, t));
      emberGlow = lerp(0.08, 0.35, smoothstep(7.0, 9.0, t));
      activeFn = t % 2.4 < 1.5 ? 'spark()' : 'musicBox()';
    } else if (t < 21.0) {
      // 9-21s: The Fire Roars & Warmth
      beat = 'the fire roars';
      bulbsLit = TOTAL_BULBS;
      starGlow = 1.0;
      const ramp = smoothstep(9.0, 10.8, t);
      fireIntensity = ramp * (1.28 + 0.16 * Math.sin(t * 7.3) + 0.08 * Math.cos(t * 13.1));
      warmth = lerp(0.28, 1.0, ramp);
      moonlight = lerp(0.65, 0.22, ramp);
      emberGlow = 0.95;
      steamStrength = smoothstep(10.0, 12.2, t);

      // Periodic log pop at ~13.5s and ~17.8s
      if ((Math.abs(t - 13.5) < 0.06 || Math.abs(t - 17.8) < 0.06) && elapsedSeconds - this.lastLogPopTime > 1.5) {
        logPop = true;
        this.lastLogPopTime = elapsedSeconds;
        this.earFlickUntil = elapsedSeconds + 0.45;
      }

      // Santa's "Ho! Ho! Ho!" when he arrives beside the tree with gifts (~16.0s)
      if (Math.abs(t - 16.0) < 0.08 && elapsedSeconds - this.lastHoHoTime > 5.0) {
        santaHoHo = true;
        this.lastHoHoTime = elapsedSeconds;
      }

      // Cycle highlighted function in code inspector during the main act
      const sub = t - 9.0;
      if (sub < 2.2) activeFn = 'flames()';
      else if (sub < 4.2) activeFn = 'levels()';
      else if (sub < 6.4) activeFn = 'sheen()';
      else if (sub < 8.4) activeFn = 'steam()';
      else if (sub < 10.4) activeFn = 'cat()';
      else activeFn = 'flames()';
    } else if (t < 27.0) {
      // 21-27s: Cozy Golden Glow (keep all lights & star ON!)
      beat = 'cozy golden glow';
      const settle = (t - 21.0) / 6.0;
      bulbsLit = TOTAL_BULBS;
      starGlow = 1.0;
      fireIntensity = lerp(1.18, 0.68, smoothstep(0.0, 0.85, settle)) + 0.08 * Math.sin(t * 6.0);
      warmth = lerp(1.0, 0.62, smoothstep(0.0, 0.9, settle));
      moonlight = lerp(0.22, 0.45, smoothstep(0.1, 0.95, settle));
      emberGlow = lerp(0.95, 0.72, settle);
      steamStrength = lerp(1.0, 0.65, settle);
      activeFn = settle < 0.5 ? 'levels()' : 'snow()';
    } else {
      // 27-30s: Gently dim lights, fire & warmth to a peaceful ending
      beat = 'goodnight & moonlight';
      const dim = smoothstep(0.0, 1.0, (t - 27.0) / 3.0);
      bulbsLit = TOTAL_BULBS;
      bulbBrightness = lerp(1.0, 0.14, dim);
      starGlow = lerp(1.0, 0.18, dim);
      fireIntensity = lerp(0.68, 0.05, dim);
      emberGlow = lerp(0.72, 0.10, dim) * (0.85 + 0.15 * Math.sin(t * 4.5));
      warmth = lerp(0.62, 0.04, dim);
      moonlight = lerp(0.45, 0.96, dim);
      steamStrength = lerp(0.65, 0.0, dim);
      activeFn = t < 28.5 ? 'dots()' : 'story()';
    }

    const messageVisible = t >= 10.8 && t <= 25.5;

    return {
      t,
      beat,
      activeFn,
      moonlight,
      warmth,
      fireIntensity,
      emberGlow,
      sparkProgress,
      bulbsLit,
      bulbBrightness,
      starGlow,
      steamStrength,
      snowCount: this.snowflakes.length,
      logPop,
      santaHoHo,
      messageVisible,
    };
  }

  private clearBuffer() {
    this.buf.fill(0);
  }

  private setPx(x: number, y: number, r: number, g: number, b: number, alpha = 1.0) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= GRID_W || iy < 0 || iy >= GRID_H) return;
    const idx = (iy * GRID_W + ix) * 3;
    if (alpha >= 0.999) {
      this.buf[idx] = r;
      this.buf[idx + 1] = g;
      this.buf[idx + 2] = b;
    } else {
      const inv = 1 - alpha;
      this.buf[idx] = this.buf[idx] * inv + r * alpha;
      this.buf[idx + 1] = this.buf[idx + 1] * inv + g * alpha;
      this.buf[idx + 2] = this.buf[idx + 2] * inv + b * alpha;
    }
  }

  private addPx(x: number, y: number, r: number, g: number, b: number) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= GRID_W || iy < 0 || iy >= GRID_H) return;
    const idx = (iy * GRID_W + ix) * 3;
    this.buf[idx] += r;
    this.buf[idx + 1] += g;
    this.buf[idx + 2] += b;
  }

  private fillRect(x0: number, y0: number, w: number, h: number, r: number, g: number, b: number, a = 1.0) {
    const x1 = Math.min(GRID_W, Math.round(x0 + w));
    const y1 = Math.min(GRID_H, Math.round(y0 + h));
    const sx = Math.max(0, Math.round(x0));
    const sy = Math.max(0, Math.round(y0));
    for (let y = sy; y < y1; y++) {
      for (let x = sx; x < x1; x++) {
        this.setPx(x, y, r, g, b, a);
      }
    }
  }

  private addGlow(cx: number, cy: number, radius: number, r: number, g: number, b: number, strength = 1.0) {
    const rCeil = Math.ceil(radius);
    const x0 = Math.max(0, Math.floor(cx - rCeil));
    const x1 = Math.min(GRID_W - 1, Math.ceil(cx + rCeil));
    const y0 = Math.max(0, Math.floor(cy - rCeil));
    const y1 = Math.min(GRID_H - 1, Math.ceil(cy + rCeil));
    const r2 = radius * radius;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          const falloff = Math.pow(1 - Math.sqrt(d2) / radius, 1.8) * strength;
          this.addPx(x, y, r * falloff, g * falloff, b * falloff);
        }
      }
    }
  }

  /**
   * Interactive touch/click handler on normalized (0..1, 0..1) canvas coords
   */
  public interactAt(normX: number, normY: number): 'fireplace' | 'window' | 'cat' | 'tree' | 'cocoa' | 'sparkle' {
    const gx = normX * GRID_W;
    const gy = normY * GRID_H;
    const now = this.lastElapsed;

    // Fireplace area
    if (gx >= 16 && gx <= 64 && gy >= 62 && gy <= 112) {
      this.extraFireUntil = now + 2.2;
      this.earFlickUntil = now + 0.55;
      return 'fireplace';
    }
    // Window / Night Sky area
    if (gx >= 158 && gx <= 212 && gy >= 18 && gy <= 78) {
      this.shootingStarStart = now;
      return 'window';
    }
    // Sleeping Tabby Cat area
    if (gx >= 52 && gx <= 76 && gy >= 118 && gy <= 136) {
      this.catHeartUntil = now + 1.8;
      this.earFlickUntil = now + 0.6;
      return 'cat';
    }
    // Cocoa Mug area
    if (gx >= 114 && gx <= 130 && gy >= 84 && gy <= 108) {
      this.extraSteamUntil = now + 3.0;
      return 'cocoa';
    }
    // Christmas Tree area
    if (gx >= 112 && gx <= 156 && gy >= 22 && gy <= 108) {
      this.treeRippleStart = now;
      return 'tree';
    }
    return 'sparkle';
  }

  public updateAndRender(dt: number, elapsed: number, canvas: HTMLCanvasElement): StoryState {
    this.lastElapsed = elapsed;
    const state = this.story(elapsed);
    if (elapsed < this.extraFireUntil) {
      state.fireIntensity = Math.max(state.fireIntensity, 1.45);
      state.warmth = Math.max(state.warmth, 0.9);
      state.emberGlow = Math.max(state.emberGlow, 0.95);
    }
    if (elapsed < this.extraSteamUntil) {
      state.steamStrength = Math.max(state.steamStrength, 1.0);
    }
    this.clearBuffer();

    // 1. Base Room Architecture (walls, floor, bookshelf, fireplace, chair, rug, tree, window)
    this.drawRoomBase(state);

    // 2. Window Outdoor Night + Snow + Streetlamp
    this.snow(dt, state);

    // 3. Fireplace Flames & Rising Embers
    this.flames(dt, state);

    // 4. Fairy Lights & Spark
    this.spark(state);

    // 5. Tree Star
    this.drawStar(state);

    // 6. Sleeping Tabby Cat
    this.cat(elapsed, state);

    // 7. Santa walking in from the right with gifts
    this.drawSantaInside(state);

    // 8. Cocoa Steam
    this.steam(dt, state);

    // 8. Dynamic Firelight Illumination & Floor Sheen
    this.levels(state);
    this.sheen(state);

    // 9. Pack to RGBA & Render via WebGL2 LED Dot Matrix
    this.dots(elapsed, canvas);

    return state;
  }

  private drawRoomBase(state: StoryState) {
    const amb = 0.24 + state.moonlight * 0.16;
    // Upper wallpaper wall
    for (let y = 0; y < 76; y++) {
      const shade = 0.85 + 0.15 * (1 - y / 76);
      const stripe = (y % 6 === 0) ? 0.94 : 1.0;
      for (let x = 0; x < GRID_W; x++) {
        const vStripe = x % 8 === 0 ? 0.95 : 1.0;
        this.setPx(
          x,
          y,
          36 * amb * shade * stripe * vStripe,
          31 * amb * shade * stripe * vStripe,
          44 * amb * shade * stripe * vStripe
        );
      }
    }

    // Wainscot wood paneling (y = 76..108)
    this.fillRect(0, 76, GRID_W, 2, 72 * amb, 52 * amb, 42 * amb);
    for (let y = 78; y < 108; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const panel = x % 14 === 0 ? 0.72 : 1.0;
        this.setPx(x, y, 48 * amb * panel, 33 * amb * panel, 28 * amb * panel);
      }
    }

    // Wooden floorboards (y = 108..150)
    for (let y = 108; y < GRID_H; y++) {
      const plankRow = Math.floor((y - 108) / 7);
      const isSeam = (y - 108) % 7 === 0;
      for (let x = 0; x < GRID_W; x++) {
        const vSeam = (x + plankRow * 17) % 34 === 0;
        const grain = 0.92 + 0.08 * hash(x * 0.3 + y * 1.7);
        const factor = (isSeam || vSeam ? 0.65 : 1.0) * grain * (0.78 + ((y - 108) / 42) * 0.28);
        this.setPx(x, y, 62 * amb * factor, 40 * amb * factor, 28 * amb * factor);
      }
    }

    // Patterned Rug (x=46..158, y=118..143)
    for (let y = 118; y < 143; y++) {
      for (let x = 46; x < 158; x++) {
        const border = x < 49 || x >= 155 || y < 120 || y >= 141;
        const diamond = ((Math.abs((x % 12) - 6) + Math.abs((y % 8) - 4)) <= 3);
        if (border) {
          this.setPx(x, y, 128 * amb, 48 * amb, 42 * amb);
        } else if (diamond) {
          this.setPx(x, y, 165 * amb, 118 * amb, 72 * amb);
        } else {
          this.setPx(x, y, 92 * amb, 34 * amb, 36 * amb);
        }
      }
    }

    // Framed Winter Painting above bookshelf (x=79..103, y=13..26)
    this.fillRect(79, 13, 24, 13, 175 * amb, 138 * amb, 62 * amb); // gold frame
    this.fillRect(81, 15, 20, 9, 24 * amb, 42 * amb, 78 * amb);    // night sky
    this.fillRect(81, 21, 20, 3, 185 * amb, 205 * amb, 225 * amb); // snowy ground
    this.setPx(97, 17, 245 * amb, 235 * amb, 185 * amb);           // tiny moon

    // Festive Evergreen Wall Garland across upper wall (x=63..156, y=5..11)
    for (let x = 63; x <= 156; x++) {
      const sag = Math.sin(((x - 63) / 31) * Math.PI) * 3.5;
      const gy = Math.round(5 + Math.abs(sag));
      for (let dy = -1; dy <= 1; dy++) {
        const leaf = 0.8 + 0.3 * hash(x * 7 + (gy + dy) * 13);
        this.setPx(x, gy + dy, 24 * amb * leaf, 84 * amb * leaf, 42 * amb * leaf);
      }
      if (x % 9 === 0) {
        this.setPx(x, gy, 235, 65, 72); // red berry / ornament
      } else if (x % 9 === 4) {
        this.setPx(x, gy + 1, 245, 205, 95); // gold bell / sparkle
      }
    }

    // Bookshelf (x=76..106, y=30..108)
    this.fillRect(76, 30, 30, 78, 42 * amb, 28 * amb, 22 * amb);
    this.fillRect(78, 32, 26, 74, 22 * amb, 16 * amb, 16 * amb);
    const shelfYs = [52, 74, 96];
    const bookColors: [number, number, number][] = [
      [155, 55, 55],
      [60, 110, 90],
      [175, 135, 65],
      [75, 95, 145],
      [135, 75, 115],
    ];
    for (let s = 0; s < shelfYs.length; s++) {
      const sy = shelfYs[s];
      this.fillRect(77, sy, 28, 2, 58 * amb, 38 * amb, 28 * amb);
      let bx = 79;
      let bi = s * 7;
      while (bx < 102) {
        const bw = 2 + Math.floor(hash(bi * 3.3) * 2);
        const bh = 10 + Math.floor(hash(bi * 5.7) * 7);
        const col = bookColors[bi % bookColors.length];
        this.fillRect(bx, sy - bh, bw, bh, col[0] * amb, col[1] * amb, col[2] * amb);
        bx += bw + 1;
        bi++;
      }
    }

    // Stone Fireplace (left: x=12..68, y=42..110; chimney x=18..62, y=0..42)
    for (let y = 0; y < 110; y++) {
      const xStart = y < 42 ? 18 : 12;
      const xEnd = y < 42 ? 62 : 68;
      const row = Math.floor(y / 6);
      const yMortar = y % 6 === 0;
      for (let x = xStart; x < xEnd; x++) {
        const xMortar = (x + row * 5) % 10 === 0;
        const stoneTone = 0.85 + 0.25 * hash(row * 19 + Math.floor((x + row * 5) / 10));
        const m = yMortar || xMortar ? 0.62 : stoneTone;
        this.setPx(x, y, 74 * amb * m, 70 * amb * m, 76 * amb * m);
      }
    }

    // Mantel shelf (x=10..70, y=42..47)
    this.fillRect(10, 42, 60, 4, 78 * amb, 50 * amb, 35 * amb);
    this.fillRect(10, 46, 60, 1, 45 * amb, 28 * amb, 20 * amb);

    // Glowing Brass Candlesticks on mantel (x=16, x=62)
    for (const cx of [16, 62]) {
      this.fillRect(cx - 1, 40, 3, 2, 195 * amb, 155 * amb, 65 * amb); // brass base
      this.fillRect(cx, 36, 1, 4, 235 * amb, 228 * amb, 210 * amb);    // candle
      const flicker = 0.85 + 0.15 * Math.sin(state.t * 11 + cx);
      this.setPx(cx, 35, 255 * flicker, 210 * flicker, 95 * flicker);  // flame
      this.addGlow(cx, 35, 4.5, 255, 175, 65, 0.25 * flicker);
    }

    // Hanging Christmas Stockings on mantel
    const stockings: [number, number, number, number][] = [
      [20, 185, 42, 48],
      [30, 45, 138, 78],
      [56, 185, 42, 48],
    ];
    for (const [sx, sr, sg, sb] of stockings) {
      this.fillRect(sx, 47, 4, 2, 225 * amb, 225 * amb, 232 * amb); // white cuff
      this.fillRect(sx, 49, 4, 6, sr * amb, sg * amb, sb * amb);     // leg
      this.fillRect(sx + 1, 53, 5, 3, sr * amb, sg * amb, sb * amb); // foot
    }

    // Hanging Wreath above mantel (cx=40, cy=24)
    for (let y = 12; y <= 36; y++) {
      for (let x = 28; x <= 52; x++) {
        const dx = x - 40;
        const dy = y - 24;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist >= 6.5 && dist <= 11.2) {
          const leaf = 0.8 + 0.35 * hash(x * 7 + y * 13);
          this.setPx(x, y, 28 * amb * leaf, 88 * amb * leaf, 42 * amb * leaf);
          if (hash(x * 19 + y * 31) > 0.9) {
            this.setPx(x, y, 190 * amb, 38 * amb, 45 * amb);
          }
        }
      }
    }
    // Red bow on wreath
    this.fillRect(38, 32, 5, 3, 185 * amb, 35 * amb, 42 * amb);
    this.fillRect(37, 35, 2, 3, 165 * amb, 30 * amb, 36 * amb);
    this.fillRect(42, 35, 2, 3, 165 * amb, 30 * amb, 36 * amb);

    // Animated Crystal Snow Globe on center of mantel (cx=40, cy=38)
    this.fillRect(37, 40, 7, 2, 95 * amb, 58 * amb, 36 * amb); // wooden base
    for (let dy = -3; dy <= 1; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy <= 10) {
          this.setPx(40 + dx, 37 + dy, 95 * amb, 140 * amb, 195 * amb);
        }
      }
    }
    this.setPx(40, 38, 35 * amb, 110 * amb, 55 * amb); // mini pine inside
    this.setPx(40, 37, 45 * amb, 125 * amb, 65 * amb);
    // Swirling snow inside globe
    const sgX = 40 + Math.round(Math.sin(state.t * 3.8) * 2);
    const sgY = 36 + Math.round(Math.cos(state.t * 4.5) * 1.5);
    this.setPx(sgX, sgY, 245, 250, 255);
    this.setPx(40 - (sgX - 40), 37, 225, 240, 255);

    // Nutcracker Soldier beside the fireplace (x=13..17, y=93..108)
    this.fillRect(13, 93, 4, 3, 28 * amb, 30 * amb, 38 * amb);  // tall hat
    this.fillRect(13, 96, 4, 3, 235 * amb, 195 * amb, 165 * amb); // face
    this.fillRect(14, 98, 2, 2, 240 * amb, 240 * amb, 245 * amb); // white beard
    this.fillRect(13, 100, 4, 4, 195 * amb, 38 * amb, 45 * amb);  // red coat
    this.setPx(14, 101, 240 * amb, 200 * amb, 75 * amb);          // gold button
    this.fillRect(13, 104, 1, 4, 45 * amb, 65 * amb, 125 * amb);  // left leg
    this.fillRect(16, 104, 1, 4, 45 * amb, 65 * amb, 125 * amb);  // right leg

    // Firebox opening (x=24..56, y=68..108)
    this.fillRect(24, 68, 32, 40, 10, 8, 10);
    // Hearth stone base
    this.fillRect(16, 108, 48, 4, 68 * amb, 64 * amb, 68 * amb);
    // Charred logs
    this.fillRect(27, 100, 26, 5, 42 * amb, 24 * amb, 16 * amb);
    this.fillRect(31, 96, 18, 4, 34 * amb, 20 * amb, 14 * amb);

    // Cozy Armchair (x=82..112, y=82..120) + Throw blanket
    this.fillRect(83, 82, 26, 20, 110 * amb, 36 * amb, 42 * amb); // backrest
    this.fillRect(80, 96, 6, 20, 92 * amb, 30 * amb, 36 * amb);  // left arm
    this.fillRect(106, 96, 6, 20, 92 * amb, 30 * amb, 36 * amb); // right arm
    this.fillRect(85, 100, 22, 14, 128 * amb, 44 * amb, 48 * amb); // cushion
    // Legs
    this.fillRect(82, 116, 3, 4, 48 * amb, 30 * amb, 20 * amb);
    this.fillRect(107, 116, 3, 4, 48 * amb, 30 * amb, 20 * amb);
    // Plaid throw blanket draped over right arm
    for (let y = 94; y < 112; y++) {
      for (let x = 104; x < 112; x++) {
        const stripe = x % 3 === 0 || y % 3 === 0;
        this.setPx(
          x,
          y,
          (stripe ? 175 : 130) * amb,
          (stripe ? 120 : 52) * amb,
          (stripe ? 75 : 44) * amb
        );
      }
    }

    // Side Table (x=115..129, y=102..124) & Cocoa Mug (x=119..125, y=96..102)
    this.fillRect(115, 102, 14, 2, 76 * amb, 48 * amb, 32 * amb);
    this.fillRect(121, 104, 2, 20, 58 * amb, 36 * amb, 24 * amb);
    this.fillRect(118, 123, 8, 2, 58 * amb, 36 * amb, 24 * amb);
    // Mug
    this.fillRect(119, 96, 6, 6, 210 * amb, 200 * amb, 190 * amb);
    this.fillRect(125, 98, 2, 3, 210 * amb, 200 * amb, 190 * amb);
    this.fillRect(120, 96, 4, 1, 90 * amb, 52 * amb, 32 * amb);

    // Christmas Tree (cx=134, y=30..104) + Festive Tree Skirt
    this.fillRect(118, 111, 32, 3, 155 * amb, 38 * amb, 45 * amb); // red tree skirt
    this.fillRect(118, 113, 32, 1, 215 * amb, 175 * amb, 75 * amb); // gold trim
    this.fillRect(131, 102, 6, 9, 56 * amb, 36 * amb, 24 * amb); // trunk
    for (let y = 30; y < 103; y++) {
      const progress = (y - 30) / 73;
      const tier = ((y - 30) % 14) / 14;
      const halfW = progress * 22 + tier * 3.5;
      for (let x = Math.round(134 - halfW); x <= Math.round(134 + halfW); x++) {
        const needle = 0.8 + 0.35 * hash(x * 11 + y * 23);
        this.setPx(x, y, 22 * amb * needle, 76 * amb * needle, 42 * amb * needle);
      }
      // Golden tinsel garlands draping across the tree
      const tinselPhase = (y - 38) % 16;
      if (y > 38 && y < 98 && tinselPhase < 2) {
        for (let x = Math.round(134 - halfW + 1); x <= Math.round(134 + halfW - 1); x += 2) {
          this.setPx(x, y, 235 * amb, 195 * amb, 90 * amb);
        }
      }
    }
    // Ornaments on tree
    const ornaments: [number, number, number, number, number][] = [
      [129, 52, 205, 50, 55],
      [139, 58, 225, 185, 65],
      [124, 72, 75, 155, 225],
      [136, 76, 210, 55, 60],
      [144, 86, 230, 190, 75],
      [121, 91, 220, 60, 65],
      [133, 93, 80, 175, 225],
    ];
    for (const [ox, oy, r, g, b] of ornaments) {
      this.setPx(ox, oy, r * amb, g * amb, b * amb);
      this.setPx(ox + 1, oy, r * amb * 0.8, g * amb * 0.8, b * amb * 0.8);
    }

    // Wrapped Gifts under tree
    this.fillRect(118, 105, 10, 7, 185 * amb, 45 * amb, 52 * amb); // red gift
    this.fillRect(122, 105, 2, 7, 230 * amb, 195 * amb, 85 * amb); // gold ribbon
    this.fillRect(138, 106, 11, 7, 45 * amb, 135 * amb, 85 * amb); // green gift
    this.fillRect(143, 106, 2, 7, 235 * amb, 235 * amb, 240 * amb); // white ribbon
    this.fillRect(128, 108, 9, 6, 55 * amb, 110 * amb, 195 * amb); // blue gift
    this.fillRect(132, 108, 1, 6, 225 * amb, 225 * amb, 235 * amb);

    // Striped Candy Canes leaning beside gifts
    for (let i = 0; i < 6; i++) {
      const col = i % 2 === 0 ? [225, 45, 55] : [245, 245, 250];
      this.setPx(115, 106 + i, col[0] * amb, col[1] * amb, col[2] * amb);
    }
    this.setPx(116, 106, 245 * amb, 245 * amb, 250 * amb);

    // Miniature Chugging Toy Train around the Christmas tree base (y=114..116)
    this.fillRect(113, 116, 42, 1, 85 * amb, 65 * amb, 48 * amb); // wooden track
    const trainPos = 116 + Math.round((Math.sin(state.t * 0.9) * 0.5 + 0.5) * 26);
    const dir = Math.cos(state.t * 0.9) >= 0 ? 1 : -1;
    // Train caboose & locomotive
    this.fillRect(trainPos, 113, 5, 3, 185 * amb, 42 * amb, 48 * amb);
    this.fillRect(trainPos + 1, 112, 2, 1, 225 * amb, 185 * amb, 65 * amb); // gold roof
    this.fillRect(trainPos + 6, 113, 6, 3, 42 * amb, 115 * amb, 68 * amb);  // engine
    const frontX = dir > 0 ? trainPos + 12 : trainPos - 1;
    this.setPx(frontX, 114, 255, 235, 145); // glowing headlight
    // Tiny steam puff
    const puffY = 110 - Math.round((state.t * 3) % 3);
    this.setPx(trainPos + 9, puffY, 210, 215, 225);

    // Hanging Paper Snowflakes & Golden Star Mobiles from ceiling (x=71, 111, 146)
    const mobiles: [number, number, boolean][] = [
      [71, 14, true],
      [111, 18, false],
      [146, 15, true],
    ];
    for (let m = 0; m < mobiles.length; m++) {
      const [mx, my, isStar] = mobiles[m];
      const sway = Math.round(Math.sin(state.t * 1.6 + m * 2.1));
      for (let ty = 0; ty < my - 3; ty++) {
        this.setPx(mx, ty, 85 * amb, 95 * amb, 115 * amb); // thin thread
      }
      const cx = mx + sway;
      if (isStar) {
        this.setPx(cx, my, 255, 215, 95);
        this.setPx(cx - 1, my, 235, 185, 75);
        this.setPx(cx + 1, my, 235, 185, 75);
        this.setPx(cx, my - 1, 235, 185, 75);
        this.setPx(cx, my + 1, 235, 185, 75);
      } else {
        this.setPx(cx, my, 205, 230, 255);
        this.setPx(cx - 1, my - 1, 175, 210, 245);
        this.setPx(cx + 1, my - 1, 175, 210, 245);
        this.setPx(cx - 1, my + 1, 175, 210, 245);
        this.setPx(cx + 1, my + 1, 175, 210, 245);
      }
    }

    // Window Frame (x=158..211, y=18..78) & Cozy Velvet Curtains
    this.fillRect(158, 18, 53, 60, 66 * amb, 46 * amb, 36 * amb);
    this.fillRect(156, 76, 57, 3, 82 * amb, 58 * amb, 44 * amb); // sill
    // Festive Poinsettia plant on window sill (x=201..206, y=71..76)
    this.fillRect(202, 74, 4, 2, 155 * amb, 78 * amb, 48 * amb); // terracotta pot
    this.setPx(203, 72, 215 * amb, 38 * amb, 52 * amb);
    this.setPx(204, 72, 215 * amb, 38 * amb, 52 * amb);
    this.setPx(202, 73, 45 * amb, 125 * amb, 65 * amb);
    this.setPx(205, 73, 45 * amb, 125 * amb, 65 * amb);
    this.setPx(203, 73, 245 * amb, 205 * amb, 85 * amb); // gold center
    // Left & right velvet curtains
    for (let y = 17; y < 80; y++) {
      const wave = 0.8 + 0.2 * Math.sin(y * 0.45);
      this.fillRect(154, y, 5, 1, 128 * amb * wave, 32 * amb * wave, 38 * amb * wave);
      this.fillRect(210, y, 5, 1, 128 * amb * wave, 32 * amb * wave, 38 * amb * wave);
    }
    this.fillRect(153, 16, 63, 2, 72 * amb, 48 * amb, 34 * amb); // curtain rod
  }

  public snow(dt: number, state: StoryState) {
    // Window interior (x=161..208, y=21..75)
    const wx0 = 161;
    const wy0 = 21;
    const ww = 47;
    const wh = 54;

    // Starry night sky gradient + distant snowy hills
    for (let y = 0; y < wh; y++) {
      const gy = wy0 + y;
      const skyT = y / wh;
      for (let x = 0; x < ww; x++) {
        const gx = wx0 + x;
        const hillY = 40 + Math.sin(x * 0.13) * 3.2;
        if (y >= hillY) {
          const snowShade = 1.0 - (y - hillY) * 0.015;
          this.setPx(
            gx,
            gy,
            (34 + state.moonlight * 26) * snowShade,
            (48 + state.moonlight * 32) * snowShade,
            (76 + state.moonlight * 42) * snowShade
          );
        } else {
          this.setPx(
            gx,
            gy,
            lerp(5, 15, skyT),
            lerp(10, 28, skyT),
            lerp(26, 56, skyT)
          );
        }
      }
    }

    // Twinkling stars & flowing Aurora Borealis in upper sky
    for (let x = 0; x < ww; x++) {
      const gx = wx0 + x;
      const waveY = 9 + Math.sin(x * 0.16 + state.t * 0.9) * 3.2;
      for (let dy = -3; dy <= 3; dy++) {
        const gy = wy0 + Math.round(waveY + dy);
        if (gy >= wy0 && gy < wy0 + 22) {
          const band = (1 - Math.abs(dy) / 3.5) * (0.28 + 0.16 * Math.sin(x * 0.22 - state.t * 1.4));
          this.addPx(gx, gy, 38 * band, 210 * band, 145 * band);
        }
      }
    }

    const stars: [number, number][] = [
      [165, 25], [174, 24], [182, 28], [190, 23], [202, 26], [195, 31], [168, 34],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      const tw = 0.45 + 0.55 * Math.sin(state.t * 3.2 + i * 2.1);
      this.addPx(sx, sy, 190 * tw, 210 * tw, 245 * tw);
    }

    // Interactive Shooting Star across the winter sky
    const shootAge = this.lastElapsed - this.shootingStarStart;
    if (shootAge >= 0 && shootAge <= 1.2) {
      const p = shootAge / 1.2;
      const sx = lerp(wx0 + 4, wx0 + ww - 6, p);
      const sy = lerp(wy0 + 4, wy0 + 20, p);
      for (let tail = 0; tail < 6; tail++) {
        const tx = Math.round(sx - tail * 1.3);
        const ty = Math.round(sy - tail * 0.45);
        if (tx >= wx0 && tx < wx0 + ww && ty >= wy0 && ty < wy0 + wh) {
          const fade = (1 - tail / 6) * (1 - p * 0.4);
          this.addPx(tx, ty, 255 * fade, 248 * fade, 210 * fade);
        }
      }
    }

    // Glowing Crescent/Full Moon (cx=170, cy=27)
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy <= 7) {
          this.setPx(170 + dx, 27 + dy, 235, 242, 255);
        }
      }
    }
    this.addGlow(170, 27, 9, 130, 165, 235, 0.25);

    // Distant snow-dusted pine silhouettes & tiny cottage on snowy hill
    const pines = [166, 171, 179, 204];
    for (const px of pines) {
      this.fillRect(px - 1, 56, 3, 4, 18, 36, 38);
      this.setPx(px, 55, 160, 190, 225);
    }
    // Cozy distant neighbor cottage (x=186..193, y=54..61) with warm lit window
    this.fillRect(186, 56, 7, 5, 38, 32, 42);
    this.fillRect(185, 55, 9, 1, 190, 210, 235); // snowy roof
    this.fillRect(188, 57, 2, 2, 255, 200, 95);  // warm cottage window

    // Outdoor Streetlamp (x=199, y=43..66)
    this.fillRect(199, 46, 1, 20, 32, 38, 52);
    this.fillRect(197, 43, 5, 3, 255, 212, 120);
    this.addGlow(199, 44, 14, 210, 145, 65, 0.48);

    // Update & draw falling snowflakes inside window bounds
    for (const s of this.snowflakes) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y >= wh) {
        s.y -= wh;
        s.x = hash(s.x * 17.3 + state.t) * ww;
      }
      if (s.x < 0) s.x += ww;
      if (s.x >= ww) s.x -= ww;

      const px = wx0 + Math.floor(s.x);
      const py = wy0 + Math.floor(s.y);
      const b = s.alpha * (145 + state.moonlight * 75);
      this.addPx(px, py, b * 0.85, b * 0.92, b);
      if (s.size > 1) {
        this.addPx(px + 1, py, b * 0.4, b * 0.45, b * 0.5);
      }
    }

    // Window mullions (crossbars) + subtle frost corners
    const amb = 0.25 + state.moonlight * 0.16;
    this.fillRect(184, 21, 2, 54, 62 * amb, 44 * amb, 36 * amb);
    this.fillRect(161, 47, 47, 2, 62 * amb, 44 * amb, 36 * amb);
    // Frosted pane corners
    this.setPx(161, 21, 145, 185, 225, 0.5);
    this.setPx(162, 21, 145, 185, 225, 0.35);
    this.setPx(161, 22, 145, 185, 225, 0.35);
    this.setPx(207, 21, 145, 185, 225, 0.5);
    this.setPx(207, 74, 145, 185, 225, 0.5);

    // Cool moonlight beam onto the right floor when room is dim
    if (state.moonlight > 0.15) {
      const m = state.moonlight * 0.22;
      for (let y = 78; y < 142; y++) {
        const prog = (y - 78) / 64;
        const left = lerp(164, 136, prog);
        const right = lerp(206, 198, prog);
        for (let x = Math.round(left); x <= Math.round(right); x++) {
          this.addPx(x, y, 45 * m, 75 * m, 135 * m);
        }
      }
    }
  }

  private drawSantaInside(state: StoryState) {
    const t = state.t;

    // Newly delivered sparkling gifts stay in the foreground beside the tree after t >= 16.2s
    if (t >= 16.2) {
      // Large golden gift box
      this.fillRect(150, 122, 11, 9, 235, 185, 55);
      this.fillRect(154, 122, 3, 9, 215, 42, 52); // red vertical ribbon
      this.fillRect(150, 125, 11, 2, 215, 42, 52); // red horizontal ribbon
      this.fillRect(153, 120, 5, 2, 235, 65, 75);  // bow
      // Small emerald gift box beside it
      this.fillRect(162, 125, 8, 6, 45, 165, 95);
      this.fillRect(165, 125, 2, 6, 245, 225, 120);
      const sp = 0.65 + 0.35 * Math.sin(t * 6.0);
      this.addGlow(156, 125, 7, 255, 215, 95, 0.28 * sp);
    }

    if (t < 12.0 || t > 24.0) return;

    let santaX = 180;
    let walking = false;
    let facingLeft = true;
    let waving = false;

    if (t < 16.0) {
      // Walk in from the right edge into the right foreground (x = 224 -> 180)
      const u = smoothstep(12.0, 16.0, t);
      santaX = Math.round(lerp(224, 180, u));
      walking = true;
      facingLeft = true;
    } else if (t < 19.5) {
      // Pause in the right foreground, place gifts & wave "HO HO!"
      santaX = 180;
      walking = false;
      facingLeft = true;
      waving = t >= 16.3;
    } else {
      // Walk back out to the right (x = 180 -> 226)
      const u = smoothstep(19.5, 24.0, t);
      santaX = Math.round(lerp(180, 226, u));
      walking = true;
      facingLeft = false;
    }

    const step = walking ? Math.round(Math.abs(Math.sin(t * 9)) * 2) : 0;
    const legSwing = walking ? Math.round(Math.sin(t * 9) * 3) : 0;
    const footY = 140 - step; // ~36px tall foreground Santa!
    const headY = footY - 34;

    // Boots & legs
    this.fillRect(santaX - 6 + legSwing, footY - 5, 5, 5, 26, 26, 32);
    this.fillRect(santaX + 2 - legSwing, footY - 5, 5, 5, 26, 26, 32);
    this.fillRect(santaX - 5 + legSwing, footY - 9, 4, 4, 185, 30, 38);
    this.fillRect(santaX + 2 - legSwing, footY - 9, 4, 4, 185, 30, 38);

    // Big cozy red coat & white fur trim
    this.fillRect(santaX - 8, footY - 22, 17, 13, 215, 35, 44);
    this.fillRect(santaX - 8, footY - 10, 17, 2, 248, 248, 252); // bottom fur trim
    this.fillRect(santaX - 1, footY - 21, 3, 11, 248, 248, 252); // center fur strip
    // Black belt & gold buckle
    this.fillRect(santaX - 8, footY - 15, 17, 2, 24, 24, 28);
    this.fillRect(santaX - 2, footY - 15, 5, 2, 245, 200, 65);

    // Face, rosy cheeks & fluffy white beard
    this.fillRect(santaX - 4, headY + 5, 9, 7, 255, 215, 185);
    this.fillRect(santaX - 5, headY + 10, 11, 6, 248, 248, 252); // big beard
    this.fillRect(santaX - 3, headY + 15, 7, 2, 240, 240, 246);
    // Eyes & rosy nose
    const eyeX = facingLeft ? santaX - 2 : santaX + 2;
    this.setPx(eyeX, headY + 7, 28, 28, 38);
    this.setPx(facingLeft ? santaX - 3 : santaX + 3, headY + 8, 245, 125, 125);

    // Santa hat + white fur brim + pom-pom
    this.fillRect(santaX - 5, headY + 3, 11, 2, 248, 248, 252); // fur brim
    this.fillRect(santaX - 4, headY, 9, 3, 215, 35, 44);       // red hat
    this.fillRect(santaX - 2, headY - 2, 5, 2, 215, 35, 44);   // hat tip
    const pomX = facingLeft ? santaX + 4 : santaX - 5;
    this.fillRect(pomX, headY, 3, 3, 250, 250, 255);           // big pom-pom

    // Big gift sack over Santa's shoulder before he drops the gifts (t < 16.3s)
    if (t < 16.3) {
      const sackX = facingLeft ? santaX + 7 : santaX - 16;
      this.fillRect(sackX, footY - 28, 10, 14, 145, 90, 50);
      this.fillRect(sackX + 1, footY - 29, 8, 2, 165, 105, 60);
      this.fillRect(sackX + 2, footY - 30, 5, 2, 235, 190, 65); // gold tie
    }

    // Waving arm + cheerful "HO HO!" sparkle glow when he greets the room
    if (waving) {
      const waveY = footY - 23 + (Math.sin(t * 12) > 0 ? -2 : 0);
      this.fillRect(santaX - 11, waveY, 3, 5, 215, 35, 44);
      this.fillRect(santaX - 11, waveY - 2, 3, 2, 248, 248, 252); // fur cuff
      this.fillRect(santaX - 11, waveY - 4, 2, 2, 255, 215, 185); // waving hand
      this.addGlow(santaX, headY - 5, 9, 255, 220, 120, 0.38);
    }
  }

  public flames(dt: number, state: StoryState) {
    // Glowing ember bed at base of logs
    const eg = state.emberGlow;
    if (eg > 0.01) {
      for (let x = 27; x <= 53; x++) {
        const pulse = 0.7 + 0.3 * Math.sin(state.t * 4.5 + x * 0.7);
        this.addPx(x, 104, 210 * eg * pulse, 55 * eg * pulse, 10 * eg);
        if (hash(x * 3.1 + Math.floor(state.t * 4)) > 0.5) {
          this.addPx(x, 103, 245 * eg * pulse, 95 * eg * pulse, 18 * eg);
        }
      }
    }

    const fi = state.fireIntensity;
    if (fi > 0.02) {
      // Procedural flame tongues inside firebox (x=28..52, y=72..103)
      for (let y = 72; y <= 102; y++) {
        const heightNorm = (102 - y) / 30;
        const maxH = 0.35 + fi * 0.65;
        if (heightNorm > maxH) continue;

        for (let x = 28; x <= 52; x++) {
          const cx = 40 + Math.sin(state.t * 6.5 + y * 0.28) * 2.2;
          const dx = Math.abs(x - cx);
          const width = (1 - heightNorm / maxH) * 11.5;
          const noise = Math.sin(x * 0.65 - state.t * 11.0) * Math.cos(y * 0.45 + state.t * 9.0);
          if (dx < width + noise * 2.2) {
            const core = clamp(1 - dx / Math.max(1, width), 0, 1);
            const heat = clamp((1 - heightNorm / maxH) * 0.8 + core * 0.5, 0, 1);
            const r = 255 * heat * fi;
            const g = (heat > 0.55 ? 210 : 105) * heat * fi;
            const b = (heat > 0.8 ? 110 : 18) * heat * fi;
            this.addPx(x, y, r, g, b);
          }
        }
      }
      this.addGlow(40, 92, 22, 255, 130, 42, 0.32 * fi);
    }

    // Rising embers/sparks
    for (const e of this.embers) {
      e.life += dt;
      if (e.life >= e.maxLife) {
        e.life = 0;
        e.x = 31 + hash(state.t * 31 + e.vx) * 18;
        e.y = 99;
      }
      if (fi > 0.15 || eg > 0.3) {
        const u = e.life / e.maxLife;
        const ex = e.x + Math.sin(state.t * 5 + e.y * 0.4) * 1.5;
        const ey = e.y + e.vy * e.life;
        if (ey > 69 && ey < 104) {
          const fade = (1 - u) * Math.max(fi, eg * 0.5);
          this.addPx(ex, ey, 255 * fade, 145 * fade, 35 * fade);
        }
      }
    }
  }

  public spark(state: StoryState) {
    const rippleAge = this.lastElapsed - this.treeRippleStart;
    const rippleActive = rippleAge >= 0 && rippleAge <= 1.5;

    // Draw lit fairy bulbs
    for (let i = 0; i < state.bulbsLit; i++) {
      const b = this.bulbs[i];
      let twinkle = (0.82 + 0.18 * Math.sin(state.t * 5.2 + i * 1.7)) * state.bulbBrightness;
      if (rippleActive && i >= 24 && i <= 63) {
        const wavePos = 24 + (rippleAge / 1.5) * 40;
        const dist = Math.abs(i - wavePos);
        if (dist < 6) {
          twinkle += (1 - dist / 6) * 0.85;
        }
      }
      this.setPx(b.x, b.y, b.r * twinkle, b.g * twinkle, b.b * twinkle);
      this.addGlow(b.x, b.y, 3.2, b.r, b.g, b.b, 0.24 * twinkle);
    }

    // Draw zipping white-hot spark with glowing tail during 2-9s
    if (state.sparkProgress >= 0 && state.sparkProgress <= 1) {
      const headIdx = Math.min(TOTAL_BULBS - 1, Math.floor(state.sparkProgress * (TOTAL_BULBS - 1)));
      for (let tail = 0; tail < 6; tail++) {
        const idx = headIdx - tail;
        if (idx < 0) break;
        const b = this.bulbs[idx];
        const fade = 1 - tail / 6;
        this.addPx(b.x, b.y, 255 * fade, 248 * fade, 230 * fade);
        this.addGlow(b.x, b.y, 4.5 * fade, 255, 225, 165, 0.45 * fade);
      }
    }
  }

  private drawStar(state: StoryState) {
    const cx = 134;
    const cy = 26;
    const sg = state.starGlow;
    if (sg <= 0.02) {
      this.setPx(cx, cy, 75, 65, 35);
      return;
    }
    const pulse = 0.9 + 0.1 * Math.sin(state.t * 4.0);
    const bright = sg * pulse;
    const pts: [number, number][] = [
      [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1],
      [-2, 0], [2, 0], [0, -2], [0, 2],
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ];
    for (const [dx, dy] of pts) {
      const d = Math.abs(dx) + Math.abs(dy);
      const f = d === 0 ? 1.0 : d === 1 ? 0.85 : 0.55;
      this.setPx(cx + dx, cy + dy, 255 * bright * f, 230 * bright * f, 120 * bright * f);
    }
    this.addGlow(cx, cy, 8, 255, 215, 95, 0.42 * bright);
  }

  public cat(elapsed: number, state: StoryState) {
    const amb = 0.25 + state.moonlight * 0.15 + state.warmth * 0.65;
    const breath = Math.sin(elapsed * 1.4) > 0.25 ? -1 : 0; // gentle chest rise/fall
    const earFlick = elapsed < this.earFlickUntil ? 1 : 0;

    // Curled tabby body on rug (cx=64, cy=127)
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -6; dx <= 5; dx++) {
        if ((dx * dx) / 36 + (dy * dy) / 9 <= 1.0) {
          const yOff = dy < 0 ? breath : 0;
          const stripe = (dx + dy) % 3 === 0 ? 0.72 : 1.0;
          this.setPx(64 + dx, 127 + dy + yOff, 185 * amb * stripe, 112 * amb * stripe, 58 * amb * stripe);
        }
      }
    }
    // Head
    this.fillRect(57, 124, 5, 4, 195 * amb, 120 * amb, 62 * amb);
    // Ears (left ear flicks on log pop!)
    this.setPx(57, 123 - earFlick, 185 * amb, 105 * amb, 55 * amb);
    this.setPx(60, 123, 185 * amb, 105 * amb, 55 * amb);
    // Closed sleeping eye
    this.setPx(58, 126, 65 * amb, 35 * amb, 20 * amb);
    // Curled tail
    this.fillRect(67, 129, 4, 1, 165 * amb, 95 * amb, 48 * amb);
    this.setPx(71, 128, 165 * amb, 95 * amb, 48 * amb);

    // Floating heart when user pets the sleeping cat
    if (elapsed < this.catHeartUntil) {
      const lift = Math.round((1.8 - (this.catHeartUntil - elapsed)) * 3.5);
      const hy = 119 - lift;
      this.setPx(58, hy, 255, 85, 115);
      this.setPx(60, hy, 255, 85, 115);
      this.fillRect(58, hy + 1, 3, 1, 255, 85, 115);
      this.setPx(59, hy + 2, 255, 85, 115);
    }
  }

  public steam(dt: number, state: StoryState) {
    for (const p of this.steamParticles) {
      p.life += dt * 0.45;
      if (p.life >= 1) {
        p.life = 0;
      }
      if (state.steamStrength > 0.05) {
        const sx = 122 + Math.sin(state.t * 2.5 + p.phase + p.life * 4.0) * 1.6;
        const sy = 94 - p.life * 13;
        const alpha = Math.sin(p.life * Math.PI) * state.steamStrength * 0.65;
        this.addPx(sx, sy, 225 * alpha, 215 * alpha, 210 * alpha);
      }
    }
  }

  public levels(state: StoryState) {
    if (state.warmth <= 0.01) return;
    // Warm golden-orange firelight radiating from (40, 96)
    const w = state.warmth * (0.85 + 0.15 * Math.sin(state.t * 8.1));
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        // Don't wash out outdoor window sky
        if (x >= 161 && x <= 207 && y >= 21 && y <= 75) continue;
        const dx = x - 40;
        const dy = y - 96;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const falloff = clamp(1 - dist / 185, 0, 1);
        const boost = 1 + falloff * falloff * 1.45 * w;
        const idx = (y * GRID_W + x) * 3;
        this.buf[idx] = this.buf[idx] * boost + falloff * 26 * w;
        this.buf[idx + 1] = this.buf[idx + 1] * (1 + falloff * falloff * 0.95 * w) + falloff * 12 * w;
        this.buf[idx + 2] = this.buf[idx + 2] * (1 + falloff * falloff * 0.45 * w);
      }
    }
  }

  public sheen(state: StoryState) {
    if (state.fireIntensity <= 0.05) return;
    const f = state.fireIntensity;
    // Flickering golden reflection across wooden floor in front of fireplace
    for (let y = 110; y < 146; y++) {
      const spread = (y - 108) * 0.9;
      for (let x = Math.round(24 - spread * 0.2); x <= Math.round(58 + spread); x++) {
        if (x < 0 || x >= GRID_W) continue;
        const dx = (x - 42) / (18 + spread);
        const wave = 0.6 + 0.4 * Math.sin(y * 0.9 - state.t * 9.0 + x * 0.2);
        const strength = clamp(1 - dx * dx, 0, 1) * (1 - (y - 110) / 38) * wave * f * 0.42;
        this.addPx(x, y, 240 * strength, 118 * strength, 32 * strength);
      }
    }
  }

  private initWebGL(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return false;

    const vsSrc = `#version 300 es
      in vec2 aPos;
      out vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        vUv.y = 1.0 - vUv.y;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fsSrc = `#version 300 es
      precision highp float;
      uniform sampler2D uTex;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uGrid;
      in vec2 vUv;
      out vec4 fragColor;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec2 gridCoord = vUv * uGrid;
        vec2 cellIdx = floor(gridCoord);
        vec2 cellUv = fract(gridCoord) - 0.5;

        // Sample nearest logical LED pixel
        vec2 texUv = (cellIdx + 0.5) / uGrid;
        vec3 col = texture(uTex, texUv).rgb;

        // Soft round LED dot mask with subtle dark gaps
        float d = length(cellUv);
        float dotMask = smoothstep(0.49, 0.25, d);

        // Additive bloom from bright neighboring pixels
        vec3 bloom = vec3(0.0);
        vec2 texel = 1.0 / uGrid;
        for (int oy = -2; oy <= 2; oy++) {
          for (int ox = -2; ox <= 2; ox++) {
            float w = exp(-float(ox * ox + oy * oy) * 0.35);
            vec3 s = texture(uTex, texUv + vec2(float(ox), float(oy)) * texel).rgb;
            float luma = dot(s, vec3(0.299, 0.587, 0.114));
            bloom += max(s - 0.42, 0.0) * smoothstep(0.35, 0.95, luma) * w;
          }
        }
        bloom *= 0.075;

        // Combine LED dot + bloom
        vec3 finalCol = col * dotMask + bloom * (0.45 + 0.55 * dotMask);

        // Subtle animated film grain
        float grain = (hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.028;
        finalCol += grain;

        // Gentle cinema vignette
        vec2 vigUv = vUv * (1.0 - vUv.yx);
        float vig = pow(clamp(vigUv.x * vigUv.y * 16.0, 0.0, 1.0), 0.18);
        finalCol *= mix(0.75, 1.0, vig);

        fragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    this.gl = gl;
    this.program = prog;
    this.tex = tex;
    this.vao = vao;
    this.uTimeLoc = gl.getUniformLocation(prog, 'uTime');
    this.uResLoc = gl.getUniformLocation(prog, 'uRes');
    this.uGridLoc = gl.getUniformLocation(prog, 'uGrid');
    return true;
  }

  public dots(elapsed: number, canvas: HTMLCanvasElement) {
    // Pack float RGB buffer into RGBA Uint8Array with tone-mapping
    for (let i = 0, p = 0; i < GRID_W * GRID_H; i++, p += 3) {
      const q = i * 4;
      this.rgba[q] = clamp(Math.round(this.buf[p]), 0, 255);
      this.rgba[q + 1] = clamp(Math.round(this.buf[p + 1]), 0, 255);
      this.rgba[q + 2] = clamp(Math.round(this.buf[p + 2]), 0, 255);
      this.rgba[q + 3] = 255;
    }

    if (!this.gl && !this.offscreen) {
      const ok = this.initWebGL(canvas);
      if (!ok) {
        this.offscreen = document.createElement('canvas');
        this.offscreen.width = GRID_W;
        this.offscreen.height = GRID_H;
        this.offCtx = this.offscreen.getContext('2d');
      }
    }

    if (this.gl && this.program && this.tex && this.vao) {
      const gl = this.gl;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, GRID_W, GRID_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.rgba);
      gl.uniform1f(this.uTimeLoc, elapsed);
      gl.uniform2f(this.uResLoc, canvas.width, canvas.height);
      gl.uniform2f(this.uGridLoc, GRID_W, GRID_H);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (this.offCtx && this.offscreen) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const imgData = new ImageData(new Uint8ClampedArray(this.rgba), GRID_W, GRID_H);
      this.offCtx.putImageData(imgData, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.offscreen, 0, 0, canvas.width, canvas.height);
    }
  }
}
