import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Pencil, Volume2, VolumeX } from 'lucide-react';
import { CustomizeDrawer } from './components/CustomizeDrawer';
import { MOOD_PRESETS, type GreetingMessage } from './config/defaultMessage';
import {
  type ActiveFunctionName,
  GRID_H,
  GRID_W,
  LOOP_DURATION,
  LivingRoomEngine,
  TOTAL_BULBS,
} from './engine/livingroom';
import { MusicEngine } from './engine/music';
import { readMessageFromUrl } from './utils/messageUrl';

interface HudTelemetry {
  t: number;
  bulbsLit: number;
  fireIntensity: number;
  snowCount: number;
  beat: string;
  activeFn: ActiveFunctionName;
  note: string;
  messageVisible: boolean;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<LivingRoomEngine | null>(null);
  const musicRef = useRef<MusicEngine | null>(null);
  const targetSizeRef = useRef<{ w: number; h: number; cssW: number; cssH: number }>({
    w: 880,
    h: 600,
    cssW: 0,
    cssH: 0,
  });
  const timeOffsetRef = useRef(0);
  const startPerfRef = useRef(0);
  const badgeTimerRef = useRef<number | null>(null);

  const [soundOn, setSoundOn] = useState(false);
  const [message, setMessage] = useState<GreetingMessage>(() => readMessageFromUrl());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cardHiddenByUser, setCardHiddenByUser] = useState(false);
  const [interactionBadge, setInteractionBadge] = useState<string | null>(null);

  const [hud, setHud] = useState<HudTelemetry>({
    t: 0,
    bulbsLit: 0,
    fireIntensity: 0,
    snowCount: 162,
    beat: 'darkness & snow',
    activeFn: 'story()',
    note: '—',
    messageVisible: false,
  });

  // Keyboard shortcut 'E' to open/close Customize & Share drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // HiDPI / Retina ResizeObserver on outer fixed viewport (prevents aspect-ratio layout oscillation)
  useEffect(() => {
    const viewport = viewportRef.current;
    const container = containerRef.current;
    if (!viewport || !container) return;

    const updateSize = () => {
      const style = window.getComputedStyle(viewport);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const padY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
      const availW = Math.max(1, viewport.clientWidth - padX);
      const availH = Math.max(1, viewport.clientHeight - padY);
      const aspect = GRID_W / GRID_H;

      let cssW = availW;
      let cssH = cssW / aspect;
      if (cssH > availH) {
        cssH = availH;
        cssW = cssH * aspect;
      }
      cssW = Math.max(1, Math.floor(cssW));
      cssH = Math.max(1, Math.floor(cssH));

      container.style.width = `${cssW}px`;
      container.style.height = `${cssH}px`;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      targetSizeRef.current = {
        w: Math.max(1, Math.floor(cssW * dpr)),
        h: Math.max(1, Math.floor(cssH * dpr)),
        cssW,
        cssH,
      };
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(viewport);
    return () => ro.disconnect();
  }, []);

  // Main 30-60 FPS animation & Web Audio loop
  useEffect(() => {
    const engine = new LivingRoomEngine();
    const music = new MusicEngine();
    engineRef.current = engine;
    musicRef.current = music;

    let rafId = 0;
    const startTime = performance.now();
    startPerfRef.current = startTime;
    let lastTime = startTime;
    let lastHudUpdate = 0;

    const frame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = (now - startTime) / 1000 + timeOffsetRef.current;

      const canvas = canvasRef.current;
      if (canvas) {
        // Apply any pending resize right before rendering in the same frame (zero blink)
        const { w, h } = targetSizeRef.current;
        if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
          canvas.width = w;
          canvas.height = h;
        }
        const state = engine.updateAndRender(dt, elapsed, canvas);
        const audioInfo = music.tick({
          t: state.t,
          bulbsLit: state.bulbsLit,
          fireIntensity: state.fireIntensity,
          logPop: state.logPop,
          santaHoHo: state.santaHoHo,
        });

        if (state.santaHoHo) {
          setInteractionBadge('🎅 Ho! Ho! Ho!');
          if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
          badgeTimerRef.current = window.setTimeout(() => setInteractionBadge(null), 2000);
        }

        // Throttle React HUD state updates to ~15 Hz for ultra-smooth canvas FPS
        if (now - lastHudUpdate >= 66) {
          lastHudUpdate = now;
          setHud({
            t: state.t,
            bulbsLit: state.bulbsLit,
            fireIntensity: state.fireIntensity,
            snowCount: state.snowCount,
            beat: state.beat,
            activeFn: state.activeFn,
            note: audioInfo.currentNote,
            messageVisible: state.messageVisible,
          });
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleToggleSound = async () => {
    if (!musicRef.current) return;
    const isNowOn = await musicRef.current.toggle();
    setSoundOn(isNowOn);
  };

  const triggerInteraction = (
    kind: 'fireplace' | 'window' | 'cat' | 'tree' | 'cocoa' | 'sparkle',
    normX: number,
    normY: number
  ) => {
    const engine = engineRef.current;
    if (!engine) return;
    const actual = engine.interactAt(normX, normY);
    const resolved = kind === 'sparkle' ? actual : kind;
    musicRef.current?.playInteraction(resolved);

    const labels: Record<typeof resolved, string> = {
      fireplace: '🔥 Hearth stoked',
      window: '🌠 Shooting star',
      cat: '🐱 Cat purred',
      tree: '🎄 Tree shimmer',
      cocoa: '☕ Fresh cocoa steam',
      sparkle: '✨ Tap fire, sky, tree, or cat',
    };
    setInteractionBadge(labels[resolved]);
    if (badgeTimerRef.current !== null) window.clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = window.setTimeout(() => setInteractionBadge(null), 1600);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    triggerInteraction('sparkle', normX, normY);
  };

  const handleTimelineSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetT = ratio * LOOP_DURATION;
    const baseElapsed = (performance.now() - startPerfRef.current) / 1000;
    timeOffsetRef.current = targetT - baseElapsed;
  };

  const preset = MOOD_PRESETS[message.preset];
  const showGreeting = (hud.messageVisible || drawerOpen) && !cardHiddenByUser;
  const loopPercent = (hud.t / LOOP_DURATION) * 100;
  const warmGlowOpacity = Math.min(0.42, 0.12 + hud.fireIntensity * 0.22);

  return (
    <div className="relative h-dvh w-full bg-[#080a0e] text-slate-100 flex flex-col overflow-hidden">
      {/* Dynamic Ambient Hearth & Aurora Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at 38% 55%, rgba(245, 158, 11, ${warmGlowOpacity}), transparent 55%), radial-gradient(circle at 72% 35%, rgba(56, 189, 248, 0.12), transparent 50%)`,
        }}
      />

      {/* Centered Cinema LED Matrix Frame */}
      <main className="relative z-10 flex-1 min-h-0 p-2.5 sm:p-5 flex flex-col items-center justify-center overflow-y-auto sm:overflow-hidden">
        <section className="relative w-full h-auto sm:h-full max-w-[960px] flex flex-col min-w-0 sm:min-h-0 bg-[#07090c]/95 border border-white/12 rounded-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
          {/* Top Telemetry HUD */}
          <div className="relative z-20 flex items-center justify-between px-3.5 py-2.5 bg-[#0b0d10]/85 backdrop-blur-md border-b border-white/[0.08] shrink-0">
            <div className="font-mono tabular-nums text-[11px] sm:text-xs text-slate-300 tracking-tight flex items-center gap-2">
              <span className="text-amber-400">●</span>
              <span>
                bulbs {hud.bulbsLit}/{TOTAL_BULBS}
              </span>
              <span className="text-slate-600">·</span>
              <span>fire {hud.fireIntensity.toFixed(1)}</span>
              <span className="text-slate-600">·</span>
              <span>snow {hud.snowCount}</span>
            </div>

            <div className="flex items-center gap-2">
              {/* Customize & Share Pill */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 font-mono text-[11px] text-slate-200 transition-colors cursor-pointer"
                title="Customize & Share Greeting (Shortcut: E)"
              >
                <Pencil className="w-3 h-3 text-amber-400" />
                <span className="hidden sm:inline">Customize</span>
              </button>

              {/* Hide/Show Message Card Toggle */}
              <button
                type="button"
                onClick={() => setCardHiddenByUser((v) => !v)}
                className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 transition-colors cursor-pointer"
                title={cardHiddenByUser ? 'Show greeting card' : 'Hide greeting card'}
                aria-label={cardHiddenByUser ? 'Show greeting card' : 'Hide greeting card'}
              >
                {cardHiddenByUser ? (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-amber-300/90" />
                )}
              </button>

              {/* Sound Pill */}
              <button
                type="button"
                onClick={handleToggleSound}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[11px] border transition-all cursor-pointer ${
                  soundOn
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200'
                }`}
              >
                {soundOn ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Sound On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-amber-300" />
                    <span>Click for Sound</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Canvas Viewport hugging 220:150 aspect ratio */}
          <div
            ref={viewportRef}
            className="relative aspect-[220/150] sm:aspect-auto sm:flex-1 sm:min-h-0 flex items-center justify-center bg-[#06080b] p-1.5 sm:p-2 overflow-hidden"
          >
            <div
              ref={containerRef}
              className="relative flex items-center justify-center shrink-0"
            >
              <canvas
                ref={canvasRef}
                onClick={handleCanvasClick}
                className="w-full h-full rounded-lg block cursor-pointer"
                title="Click fireplace, sky, tree, cocoa, or cat to interact"
                aria-label="Procedural winter living room LED dot-matrix animation"
              />

              {/* Subtle Interactive Feedback Pill */}
              {interactionBadge && (
                <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#0b0d10]/85 border border-white/15 font-mono text-[11px] text-amber-200 shadow-lg backdrop-blur-md">
                  {interactionBadge}
                </div>
              )}

              {/* On-Screen Customizable Greeting Overlay (Desktop/Tablet only so phone canvas stays 100% clear) */}
              <div
                className={`hidden sm:flex pointer-events-none absolute inset-0 items-center justify-center p-4 transition-all duration-1000 ${
                  showGreeting
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 translate-y-3 scale-[0.98]'
                }`}
              >
                <div
                  className={`pointer-events-auto max-w-xs sm:max-w-sm w-full bg-[#0b0d10]/74 backdrop-blur-md border ${preset.borderClass} ${preset.glowClass} rounded-xl px-4 py-3 text-center`}
                >
                  <div
                    className={`font-mono text-[10px] uppercase tracking-[0.2em] ${preset.badgeClass} mb-1`}
                  >
                    {message.to}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-100/95 leading-relaxed whitespace-pre-line font-normal">
                    {message.msg}
                  </p>
                  <div className={`mt-2 font-mono text-[11px] ${preset.signatureClass}`}>
                    {message.from}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Greeting Card below the canvas (smooth 1s expand + fade, never covers scene) */}
          <div
            className={`sm:hidden grid transition-all duration-1000 ease-in-out ${
              showGreeting
                ? 'grid-rows-[1fr] opacity-100'
                : 'grid-rows-[0fr] opacity-0 pointer-events-none'
            }`}
          >
            <div className="overflow-hidden">
              <div className="px-3 py-3 bg-[#090c11] border-t border-white/[0.07]">
                <div
                  className={`w-full bg-[#0b0d10]/90 border ${preset.borderClass} ${preset.glowClass} rounded-xl px-4 py-3 text-center transition-transform duration-1000 ease-out ${
                    showGreeting ? 'translate-y-0' : 'translate-y-2'
                  }`}
                >
                  <div
                    className={`font-mono text-[10px] uppercase tracking-[0.2em] ${preset.badgeClass} mb-1`}
                  >
                    {message.to}
                  </div>
                  <p className="text-xs text-slate-100/95 leading-relaxed whitespace-pre-line font-normal">
                    {message.msg}
                  </p>
                  <div className={`mt-2 font-mono text-[11px] ${preset.signatureClass}`}>
                    {message.from}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive 30s Timeline Scrubber */}
          <div
            onClick={handleTimelineSeek}
            title="Click to jump anywhere in the 30s story loop"
            className="h-1.5 w-full bg-white/[0.06] hover:bg-white/[0.12] cursor-pointer transition-colors group"
          >
            <div
              className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-400 transition-[width] duration-100 ease-linear"
              style={{ width: `${loopPercent}%` }}
            />
          </div>

          {/* Bottom Status Bar + Interactive Magic Controls */}
          <div className="px-3.5 py-2 bg-[#0b0d10]/90 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
            <div className="truncate">
              <span className="text-amber-300">♪ {hud.note}</span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="text-slate-200">{hud.beat}</span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="text-slate-500">{hud.t.toFixed(1)}s / 30.0s</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => triggerInteraction('fireplace', 40 / GRID_W, 88 / GRID_H)}
                className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/35 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
                title="Stoke Fireplace"
              >
                🔥 Fire
              </button>
              <button
                type="button"
                onClick={() => triggerInteraction('window', 184 / GRID_W, 35 / GRID_H)}
                className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/35 text-slate-300 hover:text-sky-200 transition-colors cursor-pointer"
                title="Launch Shooting Star"
              >
                🌠 Star
              </button>
              <button
                type="button"
                onClick={() => triggerInteraction('tree', 134 / GRID_W, 65 / GRID_H)}
                className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/35 text-slate-300 hover:text-emerald-200 transition-colors cursor-pointer"
                title="Shimmer Tree Lights"
              >
                🎄 Tree
              </button>
              <button
                type="button"
                onClick={() => triggerInteraction('cat', 64 / GRID_W, 127 / GRID_H)}
                className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/35 text-slate-300 hover:text-rose-200 transition-colors cursor-pointer"
                title="Pet Sleeping Cat"
              >
                🐱 Cat
              </button>
              <button
                type="button"
                onClick={() => triggerInteraction('cocoa', 122 / GRID_W, 96 / GRID_H)}
                className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/35 text-slate-300 hover:text-amber-200 transition-colors cursor-pointer"
                title="Warm Cocoa Steam"
              >
                ☕ Cocoa
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Customize & Share Drawer */}
      <CustomizeDrawer
        isOpen={drawerOpen}
        message={message}
        onChange={setMessage}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}

export default App;
