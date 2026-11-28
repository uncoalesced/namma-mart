// Engineered by uncoalesced
import React from 'react';
import {
  Bike,
  Coffee,
  Cpu,
  Monitor,
  Package,
  Play,
  Receipt,
  ShieldAlert,
} from 'lucide-react';
import { MosaicMark } from '../components/MosaicMark';
import { ROLE_SPRITES } from '../assets/spriteManifest';
import { QualityMode, SHIFT_CONFIG } from '../types/contracts';

export interface LandingScreenProps {
  qualityMode: QualityMode;
  onSelectQualityMode: (mode: QualityMode) => void;
  onStartShift: () => void;
}

export function detectRecommendedQualityMode(): QualityMode {
  if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency <= 4) {
    return 'low-spec';
  }
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const gl =
        canvas.getContext('webgl2') ||
        canvas.getContext('webgl');
      if (!gl) {
        return 'low-spec';
      }
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const renderer = String(
          gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? ''
        ).toLowerCase();
        if (
          renderer.includes('swiftshader') ||
          renderer.includes('llvmpipe') ||
          renderer.includes('software') ||
          renderer.includes('intel')
        ) {
          return 'low-spec';
        }
      }
    } catch {
      return 'low-spec';
    }
  }
  return 'gpu';
}

interface RoleCard {
  index: string;
  title: string;
  detail: string;
  hotkey: string;
  icon: 'stock' | 'billing' | 'delivery' | 'chaos';
}

const ROLE_CARDS: readonly RoleCard[] = [
  {
    index: '01',
    title: 'Stock & Shelves',
    detail: 'Keep all 5 Bangalore essentials stocked from backroom crates.',
    hotkey: 'KEY 1 / WASD',
    icon: 'stock',
  },
  {
    index: '02',
    title: 'Billing & Eclairs',
    detail: 'Scan walk-in baskets, hand over INR 2 Eclairs change, and close UPI bills.',
    hotkey: 'KEY 2 / CLICK',
    icon: 'billing',
  },
  {
    index: '03',
    title: '15s Delivery Scooter',
    detail: 'Pack Zepto, Blinkit, and Instamart tickets, mount scooter, and race to Silk Board.',
    hotkey: 'KEY 3 / SPACE',
    icon: 'delivery',
  },
  {
    index: '04',
    title: '20s Chaos Events',
    detail: 'Reboot frozen UPI routers, sweep rain spills, and settle INR 5 carry bag disputes.',
    hotkey: 'KEY 4 / MASH',
    icon: 'chaos',
  },
];

function renderRoleIcon(icon: RoleCard['icon']): React.ReactNode {
  switch (icon) {
    case 'stock':
      return <Package className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />;
    case 'billing':
      return <Receipt className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />;
    case 'delivery':
      return <Bike className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />;
    case 'chaos':
      return <ShieldAlert className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />;
  }
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  qualityMode,
  onSelectQualityMode,
  onStartShift,
}) => {
  return (
    <div className="fixed inset-0 z-30 bg-midnight text-parchment flex items-center justify-center p-4 md:p-6 overflow-y-auto">
      <section className="w-full max-w-4xl bg-surface border border-border rounded-[10px] p-5 md:p-7 space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3.5">
            <MosaicMark size={48} />
            <div>
              <p className="nm-eyebrow">Indiranagar Friday 7 PM Rush</p>
              <h1 className="nm-heading text-2xl md:text-3xl text-parchment tracking-tight">
                namma mart
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2" role="group" aria-label="Graphics Quality Mode">
            <button
              type="button"
              onClick={() => onSelectQualityMode('gpu')}
              className={`px-3 py-2 rounded-[4px] border text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-150 ${
                qualityMode === 'gpu'
                  ? 'bg-terracotta border-parchment text-parchment'
                  : 'bg-midnight border-border text-muted hover:text-parchment'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />
              GPU
            </button>
            <button
              type="button"
              onClick={() => onSelectQualityMode('low-spec')}
              className={`px-3 py-2 rounded-[4px] border text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-150 ${
                qualityMode === 'low-spec'
                  ? 'bg-terracotta border-parchment text-parchment'
                  : 'bg-midnight border-border text-muted hover:text-parchment'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" strokeWidth={1.75} />
              Low-Spec
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ROLE_CARDS.map((card) => (
            <div
              key={card.index}
              className="border border-border rounded-[10px] bg-midnight p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={ROLE_SPRITES[card.icon]}
                  alt={card.title}
                  width={44}
                  height={44}
                  className="w-11 h-11 rounded-[4px] border border-border bg-surface object-contain p-0.5 shrink-0"
                />
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="nm-numeral text-xs px-1.5 py-0.5 rounded-[4px] bg-surface border border-border text-parchment shrink-0">
                      {card.index}
                    </span>
                    {renderRoleIcon(card.icon)}
                    <h2 className="nm-heading text-sm text-parchment">{card.title}</h2>
                  </div>
                  <p className="text-xs md:text-sm text-muted leading-relaxed">{card.detail}</p>
                </div>
              </div>
              <div className="border-t border-border pt-2 flex items-center justify-between text-xs font-mono text-muted">
                <span>CONTROL</span>
                <span className="text-parchment">{card.hotkey}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="border border-border rounded-[10px] bg-midnight divide-y sm:divide-y-0 sm:divide-x divide-border grid grid-cols-1 sm:grid-cols-3">
          <div className="p-3.5">
            <p className="nm-eyebrow">Shift Duration</p>
            <p className="nm-numeral text-lg text-parchment mt-0.5">
              {SHIFT_CONFIG.SHIFT_DURATION_SEC}s
            </p>
          </div>
          <div className="p-3.5">
            <p className="nm-eyebrow">Revenue Target</p>
            <p className="nm-numeral text-lg text-parchment mt-0.5">
              INR {SHIFT_CONFIG.TARGET_REVENUE_INR.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-3.5">
            <p className="nm-eyebrow">Min Google Maps Rating</p>
            <p className="nm-numeral text-lg text-parchment mt-0.5">
              {SHIFT_CONFIG.MIN_WIN_RATING.toFixed(1)} / 5.0
            </p>
          </div>
        </div>

        <footer className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-muted font-mono">
            <Coffee className="w-4 h-4 text-terracotta shrink-0" strokeWidth={1.75} />
            <span>Trigger Filter Coffee Rush anytime for an 8s delivery speed bonus.</span>
          </div>
          <button
            type="button"
            onClick={onStartShift}
            className="px-5 py-3 bg-terracotta text-parchment border border-parchment rounded-[4px] font-mono text-sm font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-oxblood transition-colors duration-150 cursor-pointer"
          >
            <Play className="w-4 h-4" strokeWidth={1.75} />
            Start {SHIFT_CONFIG.SHIFT_DURATION_SEC}s Shift
          </button>
        </footer>
      </section>
    </div>
  );
};
