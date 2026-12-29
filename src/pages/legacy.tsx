/**
 * Legacy Dashboard & Gallery Components
 * Original cyberpunk UI system components
 */

import { DollarSign, FileText, HelpCircle, Info, Monitor, Play, Settings, User } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useLayoutEffect, useRef, useState } from 'react';
import { getLegacyFramePoints, type LegacyFrameShape } from './legacy-frame-geometry';

// --- Shared Components ---

const PANEL_VERSIONS = [1, 2, 3, 4, 5, 6, 7] as const;

function LegacyFrame({ shape }: { shape: LegacyFrameShape }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [points, setPoints] = useState('');

  useLayoutEffect(() => {
    const frame = ref.current;
    if (!frame) return;

    // Client sizes cover the first paint; the observer retains fractional sizes on resize.
    setPoints(getLegacyFramePoints(shape, frame.clientWidth, frame.clientHeight));
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setPoints(getLegacyFramePoints(shape, width, height));
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [shape]);

  return (
    <span ref={ref} data-legacy-frame={shape} className="arise-docs-legacy-frame" aria-hidden="true">
      <svg width="100%" height="100%" focusable="false">
        <polygon points={points} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

const CyberPanel = ({
  children,
  title,
  className = '',
  version = 1,
}: {
  children?: React.ReactNode;
  title?: string;
  className?: string;
  version?: typeof PANEL_VERSIONS[number];
}) => {
  return (
    <div className={`relative ${className}`}>
      <LegacyFrame shape={`v${version}`} />

      {version === 1 && (
        <>
          <div className="absolute top-5 left-5 w-8 h-1 bg-[color:var(--legacy-accent-bright)]" />
          <div className="absolute top-5 left-5 w-1 h-8 bg-[color:var(--legacy-accent-bright)]" />
          <div className="absolute top-5 right-5 w-8 h-1 bg-[color:var(--legacy-accent-bright)]" />
          <div className="absolute top-5 right-5 w-1 h-8 bg-[color:var(--legacy-accent-bright)]" />
        </>
      )}

      {version === 2 && (
        <div className="absolute bottom-2 left-8 right-8 h-4 flex gap-1 px-4">
          <div className="flex-1 bg-[color:var(--legacy-accent-muted)] border-t border-[color:var(--docs-frame)]" />
          <div className="flex-1 bg-[color:var(--legacy-accent-muted)] border-t border-[color:var(--docs-frame)]" />
        </div>
      )}

      {version === 3 && (
        <div className="absolute top-6 left-1 right-1 h-5 bg-[color:var(--legacy-accent-quiet)] border-b border-[color:var(--docs-frame)]" />
      )}

      <div className="absolute top-6 right-6 w-12 h-px bg-[color:var(--legacy-accent-muted)]" />
      <div className="absolute top-7 right-6 w-8 h-px bg-[color:var(--legacy-accent-muted)]" />

      <div className="relative p-6 h-full">
        {title && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-6 py-1 arise-docs-legacy-title text-[9px] font-black tracking-[0.3em] uppercase">
            {title}
          </div>
        )}
        <div className="h-full">{children}</div>
      </div>
    </div>
  );
};

const CyberButton = ({
  icon: Icon,
  label,
  onClick,
}: {
  icon: any;
  label: string;
  onClick?: () => void;
}) => (
  <motion.button
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    type="button"
    onClick={onClick}
    className="arise-docs-legacy-button cyber-shape-frame flex items-center w-full group"
  >
    <div className="arise-docs-legacy-button-icon p-3">
      <Icon aria-hidden="true" size={20} strokeWidth={2.5} />
    </div>
    <div className="px-4 py-2 text-[10px] font-black tracking-[0.2em] uppercase">
      {label}
    </div>
  </motion.button>
);

const LiveIndicator = ({ withText = false }: { withText?: boolean }) => (
  <div className="flex items-center group">
    <div className="arise-docs-legacy-live-label px-6 py-3 font-black tracking-tighter italic text-2xl">
      LIVE
    </div>
    <div className="arise-docs-legacy-live-status relative px-4 py-3 flex items-center gap-4">
      <LegacyFrame shape="live-right" />
      {withText && (
        <div className="relative flex flex-col">
          <span className="text-[8px] font-bold text-[color:var(--docs-ink)] uppercase leading-none">
            Status
          </span>
          <span className="text-[10px] font-black text-[color:var(--docs-visible-accent)] uppercase tracking-widest">
            Active
          </span>
        </div>
      )}
      <div className="relative bg-[color:var(--legacy-accent-quiet)] p-2 border border-[color:var(--docs-frame)]">
        <Play aria-hidden="true" size={18} className="fill-[var(--docs-visible-accent)] text-[color:var(--docs-visible-accent)]" />
      </div>
    </div>
  </div>
);

// --- Pages ---

export const Dashboard = () => (
  <div className="arise-docs-legacy max-w-6xl w-full grid grid-cols-12 gap-6">
    <div className="col-span-12 md:col-span-8">
      <CyberPanel version={1} title="MAIN_VIEW" className="h-96">
        <div className="flex flex-col items-center justify-center h-full gap-4 opacity-40">
          <Monitor size={64} className="text-[color:var(--docs-visible-accent)]" />
          <p className="font-mono text-sm tracking-[0.5em]">SYSTEM_ONLINE</p>
        </div>
      </CyberPanel>
    </div>
    <div className="col-span-12 md:col-span-4 space-y-6">
      <CyberPanel version={3} title="STATS" className="h-44">
        <div className="space-y-4">
          <div className="h-2 w-full bg-[color:var(--legacy-accent-muted)] rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '85%' }}
              className="h-full bg-[color:var(--docs-accent)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="h-8 bg-[color:var(--legacy-accent-subtle)] border border-[color:var(--legacy-accent-muted)]" />
            <div className="h-8 bg-[color:var(--legacy-accent-subtle)] border border-[color:var(--legacy-accent-muted)]" />
          </div>
        </div>
      </CyberPanel>
      <CyberPanel version={2} title="ACTIVITY" className="h-44">
        <div className="flex items-end justify-between h-full p-2">
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              className="w-2 bg-[color:var(--docs-frame)]"
              style={{ height: `${Math.random() * 100}%` }}
            />
          ))}
        </div>
      </CyberPanel>
    </div>
    <div className="col-span-12 md:col-span-4">
      <LiveIndicator withText />
    </div>
    <div className="col-span-12 md:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-4">
      <CyberButton icon={User} label="Profile" />
      <CyberButton icon={DollarSign} label="Wallet" />
      <CyberButton icon={Settings} label="Config" />
      <CyberButton icon={FileText} label="Logs" />
    </div>
  </div>
);

export const PanelsGallery = () => (
  <div className="arise-docs-legacy max-w-6xl w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
    {PANEL_VERSIONS.map((version) => (
      <div key={version} className="space-y-4">
        <div className="text-[color:var(--docs-visible-accent)] font-mono text-xs tracking-widest">
          VERSION_0{version}
        </div>
        <CyberPanel version={version} className="h-48">
          <div className="flex items-center justify-center h-full text-[color:var(--docs-ink)] font-mono text-[10px]">
            CLIP_PATH: V{version}
          </div>
        </CyberPanel>
      </div>
    ))}
  </div>
);

export const ElementsGallery = () => (
  <div className="arise-docs-legacy max-w-6xl w-full space-y-12">
    <section className="space-y-6">
      <h2 className="text-[color:var(--docs-visible-accent)] font-mono text-sm tracking-[0.3em] border-b border-[color:var(--legacy-accent-muted)] pb-2">
        INDICATORS
      </h2>
      <div className="flex flex-wrap gap-8">
        <LiveIndicator />
        <LiveIndicator withText />
      </div>
    </section>

    <section className="space-y-6">
      <h2 className="text-[color:var(--docs-visible-accent)] font-mono text-sm tracking-[0.3em] border-b border-[color:var(--legacy-accent-muted)] pb-2">
        BUTTONS
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <CyberButton icon={User} label="About Me" />
        <CyberButton icon={DollarSign} label="Donate" />
        <CyberButton icon={FileText} label="Rules" />
        <CyberButton icon={Settings} label="Settings" />
        <CyberButton icon={HelpCircle} label="FAQ" />
        <CyberButton icon={Info} label="Info" />
      </div>
    </section>

    <section className="space-y-6">
      <h2 className="text-[color:var(--docs-visible-accent)] font-mono text-sm tracking-[0.3em] border-b border-[color:var(--legacy-accent-muted)] pb-2">
        DECORATIVE
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="relative h-24"><LegacyFrame shape="panel" /></div>
        <div className="relative h-24"><LegacyFrame shape="tall" /></div>
        <div className="relative h-24"><LegacyFrame shape="v1" /></div>
        <div className="relative h-24"><LegacyFrame shape="v7" /></div>
      </div>
    </section>
  </div>
);
