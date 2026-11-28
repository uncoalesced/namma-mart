// Engineered by uncoalesced
import React, { useState } from 'react';
import { Monitor, Cpu, Store, Bike } from 'lucide-react';
import { MosaicMark } from './components/MosaicMark';
import {
  ITEM_DEFINITIONS,
  PALETTE_HEX,
  QualityMode,
  SHIFT_CONFIG,
} from './types/contracts';

const SWATCHES: Array<{ label: string; hex: string; role: string }> = [
  { label: '01 Midnight', hex: PALETTE_HEX.midnight, role: 'Ground / Night Sky' },
  { label: '02 Forest', hex: PALETTE_HEX.forest, role: 'Shelves / Canopies' },
  { label: '03 Parchment', hex: PALETTE_HEX.parchment, role: 'Ink / Floor / Receipt' },
  { label: '04 Terracotta', hex: PALETTE_HEX.terracotta, role: 'Primary CTA / Scooter' },
  { label: '05 Oxblood', hex: PALETTE_HEX.oxblood, role: 'Chaos / UPI Alert' },
];

export const App: React.FC = () => {
  const [qualityMode, setQualityMode] = useState<QualityMode>('gpu');

  return (
    <main className="w-full h-full bg-midnight text-parchment flex items-center justify-center p-6 overflow-y-auto">
      <section className="w-full max-w-3xl bg-surface border border-border rounded-[10px] p-6 space-y-6">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <MosaicMark size={44} />
            <div>
              <p className="nm-eyebrow">Indiranagar Friday 7 PM Rush</p>
              <h1 className="nm-heading text-2xl text-parchment">namma mart</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQualityMode('gpu')}
              className={`px-3 py-1.5 rounded-[4px] border text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-150 ${
                qualityMode === 'gpu'
                  ? 'bg-terracotta border-parchment text-parchment'
                  : 'bg-midnight border-border text-muted'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />
              GPU
            </button>
            <button
              type="button"
              onClick={() => setQualityMode('low-spec')}
              className={`px-3 py-1.5 rounded-[4px] border text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-150 ${
                qualityMode === 'low-spec'
                  ? 'bg-terracotta border-parchment text-parchment'
                  : 'bg-midnight border-border text-muted'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" strokeWidth={1.75} />
              Low-Spec
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-border rounded-[10px] p-4 bg-midnight space-y-2">
            <div className="flex items-center gap-2 text-parchment nm-heading text-sm">
              <Store className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
              <span>Kirana Owner Loop</span>
            </div>
            <p className="text-sm text-muted leading-relaxed">
              Restock {Object.keys(ITEM_DEFINITIONS).length} essentials, scan walk-ins, give
              Eclairs for missing change, and clear chaos events inside the 3D store.
            </p>
          </div>
          <div className="border border-border rounded-[10px] p-4 bg-midnight space-y-2">
            <div className="flex items-center gap-2 text-parchment nm-heading text-sm">
              <Bike className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
              <span>Sole Delivery Driver</span>
            </div>
            <p className="text-sm text-muted leading-relaxed">
              Mount the scooter at the storefront dock and hit INR{' '}
              <span className="nm-numeral text-parchment">
                {SHIFT_CONFIG.TARGET_REVENUE_INR.toLocaleString('en-IN')}
              </span>{' '}
              in{' '}
              <span className="nm-numeral text-parchment">
                {SHIFT_CONFIG.SHIFT_DURATION_SEC}s
              </span>{' '}
              above {SHIFT_CONFIG.MIN_WIN_RATING} stars.
            </p>
          </div>
        </div>

        <div className="border-t border-border pt-4 space-y-2">
          <p className="nm-eyebrow">Locked Traditional Palette</p>
          <div className="divide-y divide-border border border-border rounded-[10px] overflow-hidden">
            {SWATCHES.map((swatch) => (
              <div
                key={swatch.hex}
                className="flex items-center justify-between px-3 py-2 bg-midnight text-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-4 h-4 rounded-[4px] border border-border inline-block shrink-0"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span className="nm-numeral text-parchment">{swatch.label}</span>
                </div>
                <span className="nm-numeral text-xs text-muted">
                  {swatch.hex} | {swatch.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <footer className="border-t border-border pt-3 flex items-center justify-between text-xs text-muted font-mono">
          <span>BASELINE SCAFFOLD READY FOR 3-BRANCH INTEGRATION</span>
          <span>MODE: {qualityMode.toUpperCase()}</span>
        </footer>
      </section>
    </main>
  );
};
