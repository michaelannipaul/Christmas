import React, { useState } from 'react';
import { Check, Copy, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_MESSAGE,
  MOOD_PRESETS,
  type GreetingMessage,
  type MoodPresetId,
} from '../config/defaultMessage';
import { buildShareableUrl } from '../utils/messageUrl';

interface CustomizeDrawerProps {
  isOpen: boolean;
  message: GreetingMessage;
  onChange: (next: GreetingMessage) => void;
  onClose: () => void;
}

export const CustomizeDrawer: React.FC<CustomizeDrawerProps> = ({
  isOpen,
  message,
  onChange,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    const url = buildShareableUrl(message);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.history.replaceState(null, '', new URL(url).hash);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback for restricted clipboard contexts
      window.prompt('Copy your personalized link:', url);
    }
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_MESSAGE });
    window.history.replaceState(null, '', window.location.pathname);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-fadeIn">
      <div
        className="w-full max-w-md h-full bg-[#101319] border-l border-white/10 shadow-2xl flex flex-col justify-between overflow-y-auto p-6"
        role="dialog"
        aria-label="Customize & Share Greeting"
      >
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-semibold tracking-wide text-slate-100">
                Customize &amp; Share
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-400 leading-relaxed">
            Personalize the greeting card that appears as the hearth warms up. Everything is
            encoded directly into the shareable URL—no database required.
          </p>

          {/* Form Fields */}
          <div className="mt-5 space-y-4">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                Recipient / Headline
              </label>
              <input
                type="text"
                value={message.to}
                onChange={(e) => onChange({ ...message, to: e.target.value })}
                placeholder="For You"
                maxLength={60}
                className="w-full px-3 py-2 rounded-lg bg-[#0b0d10] border border-white/10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-400/60"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                Personal Message
              </label>
              <textarea
                rows={4}
                value={message.msg}
                onChange={(e) => onChange({ ...message, msg: e.target.value })}
                placeholder="Write a warm winter note..."
                maxLength={320}
                className="w-full px-3 py-2 rounded-lg bg-[#0b0d10] border border-white/10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-400/60 resize-none leading-relaxed"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                Signature / From
              </label>
              <input
                type="text"
                value={message.from}
                onChange={(e) => onChange({ ...message, from: e.target.value })}
                placeholder="— Sent with warmth"
                maxLength={60}
                className="w-full px-3 py-2 rounded-lg bg-[#0b0d10] border border-white/10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-amber-400/60"
              />
            </div>

            {/* Mood Presets */}
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-2">
                Mood Preset
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(MOOD_PRESETS) as MoodPresetId[]).map((id) => {
                  const preset = MOOD_PRESETS[id];
                  const active = message.preset === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onChange({ ...message, preset: id })}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        active
                          ? 'bg-white/10 border-white/30 text-white'
                          : 'bg-[#0b0d10] border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: preset.accentHex }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-6 mt-6 border-t border-white/10 space-y-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0b0d10] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-amber-500/15"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>Personalized Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Personalized Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="w-full py-2 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 text-xs font-mono flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to defaultMessage.ts</span>
          </button>
        </div>
      </div>
    </div>
  );
};
