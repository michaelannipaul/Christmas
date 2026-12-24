import React, { useState } from 'react';
import { Bell, Copy, Check, Flame, Heart, Pencil, Sparkles, Star } from 'lucide-react';
import { MOOD_PRESETS, type GreetingMessage } from '../config/defaultMessage';
import { buildShareableUrl } from '../utils/messageUrl';

interface HolidayPanelProps {
  message: GreetingMessage;
  beat: string;
  note: string;
  onOpenCustomize: () => void;
  onTrigger: (kind: 'fireplace' | 'window' | 'cat' | 'tree' | 'cocoa' | 'sparkle') => void;
}

const JOY_WISHES = [
  'May your heart be light and your cocoa warm.',
  'Little moments of wonder make the brightest memories.',
  'Wishing you peace, laughter, and starlit nights.',
  'Every twinkling light carries a warm wish for you.',
  'Here is to cozy fires, gentle snow, and happy days ahead.',
];

export const HolidayPanel: React.FC<HolidayPanelProps> = ({
  message,
  beat,
  note,
  onOpenCustomize,
  onTrigger,
}) => {
  const [joyCount, setJoyCount] = useState(1);
  const [wishIdx, setWishIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const preset = MOOD_PRESETS[message.preset];

  const handleSendJoy = () => {
    setJoyCount((c) => c + 1);
    setWishIdx((i) => (i + 1) % JOY_WISHES.length);
    onTrigger('tree');
  };

  const handleQuickCopy = async () => {
    const url = buildShareableUrl(message);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copy your personalized link:', url);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0d1016]/95 border border-white/10 rounded-2xl overflow-hidden shadow-2xl p-4 sm:p-5 justify-between gap-4 overflow-y-auto code-scroll">
      {/* Top: Personalized Holiday Greeting Card */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300">
              Winter Wishes
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/25 font-mono text-[10px] text-amber-300">
            ♪ {note} · {beat}
          </span>
        </div>

        {/* Warm Greeting Card */}
        <div
          className={`relative rounded-xl bg-gradient-to-br from-[#141923] to-[#0c0f15] border ${preset.borderClass} ${preset.glowClass} p-4 sm:p-5`}
        >
          <div
            className={`font-mono text-[11px] uppercase tracking-[0.2em] ${preset.badgeClass} mb-2`}
          >
            {message.to}
          </div>
          <p className="text-sm sm:text-[15px] text-slate-100 leading-relaxed whitespace-pre-line">
            {message.msg}
          </p>
          <div className={`mt-3 font-mono text-xs ${preset.signatureClass}`}>
            {message.from}
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCustomize}
              className="flex-1 py-1.5 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-amber-400" />
              <span>Edit Message</span>
            </button>
            <button
              type="button"
              onClick={handleQuickCopy}
              className="flex-1 py-1.5 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs font-medium text-amber-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Share Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Joy Spark Jar */}
        <div className="rounded-xl bg-[#11151d] border border-white/[0.08] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Holiday Joy Sparks
            </span>
            <span className="font-mono text-xs text-rose-300 flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
              {joyCount} {joyCount === 1 ? 'spark' : 'sparks'}
            </span>
          </div>

          <p className="text-xs text-slate-300/90 italic leading-relaxed">
            “{JOY_WISHES[wishIdx]}”
          </p>

          <button
            type="button"
            onClick={handleSendJoy}
            className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-amber-500/20 via-rose-500/20 to-amber-500/20 hover:from-amber-500/30 hover:via-rose-500/30 hover:to-amber-500/30 border border-amber-400/30 text-amber-100 text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Send a Spark of Happiness</span>
          </button>
        </div>
      </div>

      {/* Bottom: Interactive Magic Triggers */}
      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
          Touch the Living Room
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onTrigger('fireplace')}
            className="px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/35 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">Stoke Fire</span>
          </button>
          <button
            type="button"
            onClick={() => onTrigger('window')}
            className="px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/35 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="truncate">Wish Star</span>
          </button>
          <button
            type="button"
            onClick={() => onTrigger('tree')}
            className="px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/35 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span className="truncate">Tree Bells</span>
          </button>
          <button
            type="button"
            onClick={() => onTrigger('cat')}
            className="px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/35 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>🐱</span>
            <span className="truncate">Pet Cat</span>
          </button>
          <button
            type="button"
            onClick={() => onTrigger('cocoa')}
            className="px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-amber-500/15 border border-white/10 hover:border-amber-400/35 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>☕</span>
            <span className="truncate">Warm Cocoa</span>
          </button>
          <button
            type="button"
            onClick={onOpenCustomize}
            className="px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-purple-500/15 border border-white/10 hover:border-purple-400/35 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>🎁</span>
            <span className="truncate">Customize</span>
          </button>
        </div>
      </div>
    </div>
  );
};
