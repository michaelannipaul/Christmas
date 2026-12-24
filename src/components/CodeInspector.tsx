import React, { useEffect, useRef, useState } from 'react';
import { CODE_TABS, type CodeTab } from '../data/codeSnippets';
import type { ActiveFunctionName } from '../engine/livingroom';

interface CodeInspectorProps {
  activeFn: ActiveFunctionName;
  fps: number;
}

const KEYWORDS = new Set([
  'const',
  'let',
  'export',
  'function',
  'return',
  'if',
  'for',
  'of',
  'new',
  'true',
  'false',
]);

function highlightLine(line: string): React.ReactNode {
  const commentIdx = line.indexOf('//');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.split(/(\s+|[()[\]{}.,:;+\-*/=<>!&|]+|'[^']*')/g);

  return (
    <>
      {tokens.map((tok, idx) => {
        if (!tok) return null;
        if (tok.startsWith("'") && tok.endsWith("'")) {
          return (
            <span key={idx} className="text-emerald-300/90">
              {tok}
            </span>
          );
        }
        if (KEYWORDS.has(tok)) {
          return (
            <span key={idx} className="text-purple-400">
              {tok}
            </span>
          );
        }
        if (/^\d+(\.\d+)?$/.test(tok)) {
          return (
            <span key={idx} className="text-amber-300/95">
              {tok}
            </span>
          );
        }
        if (/^(number|boolean|string|StoryState|WebGL2RenderingContext)$/.test(tok)) {
          return (
            <span key={idx} className="text-cyan-300/90">
              {tok}
            </span>
          );
        }
        if (
          /^(story|snow|spark|flames|levels|sheen|steam|cat|dots|musicBox|hearthCrackle|addPx|addGlow|clamp|dist|Math|sin|cos|length|fract|smoothstep)$/.test(
            tok
          )
        ) {
          return (
            <span key={idx} className="text-sky-300">
              {tok}
            </span>
          );
        }
        return (
          <span key={idx} className="text-slate-300">
            {tok}
          </span>
        );
      })}
      {commentPart && <span className="text-slate-500 italic">{commentPart}</span>}
    </>
  );
}

export const CodeInspector: React.FC<CodeInspectorProps> = ({ activeFn, fps }) => {
  const [selectedTab, setSelectedTab] = useState<'livingroom.ts' | 'music.ts'>('livingroom.ts');
  const [manualOverride, setManualOverride] = useState(false);
  const overrideTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const triggerManualOverride = (ms: number) => {
    setManualOverride(true);
    if (overrideTimerRef.current !== null) {
      window.clearTimeout(overrideTimerRef.current);
    }
    overrideTimerRef.current = window.setTimeout(() => {
      setManualOverride(false);
    }, ms);
  };

  useEffect(() => {
    return () => {
      if (overrideTimerRef.current !== null) {
        window.clearTimeout(overrideTimerRef.current);
      }
    };
  }, []);

  // Auto-switch tab when musicBox() is active unless user recently clicked a tab
  const effectiveTabId: CodeTab['id'] = manualOverride
    ? selectedTab
    : activeFn === 'musicBox()'
    ? 'music.ts'
    : 'livingroom.ts';

  const currentTab = CODE_TABS.find((t) => t.id === effectiveTabId) || CODE_TABS[0];
  const activeRange = currentTab.functionRanges[activeFn];

  // Smoothly auto-scroll to active function block
  useEffect(() => {
    if (!activeRange || manualOverride) return;
    const container = scrollContainerRef.current;
    const targetEl = lineRefs.current[activeRange[0]];
    if (!container || !targetEl) return;

    const targetTop = targetEl.offsetTop - container.clientHeight * 0.25;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
  }, [activeFn, effectiveTabId, activeRange, manualOverride]);

  const handleTabClick = (id: 'livingroom.ts' | 'music.ts') => {
    setSelectedTab(id);
    triggerManualOverride(6000);
  };

  return (
    <div className="flex flex-col h-full bg-[#0d1015] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
      {/* IDE Header Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#12161d] border-b border-white/[0.07] shrink-0">
        <div className="flex items-center gap-1.5">
          {CODE_TABS.map((tab) => {
            const isActive = tab.id === currentTab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#1b212c] text-slate-100 border border-white/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-emerald-400/90">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
          <span>running · {fps} fps</span>
        </div>
      </div>

      {/* Code Body */}
      <div
        ref={scrollContainerRef}
        onWheel={() => triggerManualOverride(5000)}
        onTouchStart={() => triggerManualOverride(5000)}
        className="flex-1 overflow-y-auto code-scroll py-2.5 px-1 font-mono text-[11.5px] leading-[1.6] select-text"
      >
        {currentTab.lines.map((line, i) => {
          const lineNum = i + 1;
          const isHighlighted =
            activeRange !== undefined && lineNum >= activeRange[0] && lineNum <= activeRange[1];

          return (
            <div
              key={`${currentTab.id}-${lineNum}`}
              ref={(el) => {
                lineRefs.current[lineNum] = el;
              }}
              className={`flex items-start px-2.5 rounded-sm transition-colors duration-300 ${
                isHighlighted
                  ? 'bg-amber-400/[0.09] border-l-2 border-amber-400/80'
                  : 'border-l-2 border-transparent hover:bg-white/[0.02]'
              }`}
            >
              <span
                className={`w-7 shrink-0 text-right pr-3 select-none ${
                  isHighlighted ? 'text-amber-300/80' : 'text-slate-600'
                }`}
              >
                {lineNum}
              </span>
              <pre className="whitespace-pre overflow-x-auto">{highlightLine(line)}</pre>
            </div>
          );
        })}
      </div>
    </div>
  );
};
