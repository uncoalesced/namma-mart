// Engineered by uncoalesced
import React, { useState } from 'react';
import { Check, Copy, RotateCcw, Star } from 'lucide-react';
import { MosaicMark } from '../components/MosaicMark';
import { GameState, SHIFT_CONFIG } from '../types/contracts';
import { isShiftWon } from '../core/gameState';
import {
  formatReceiptText,
  generateGoogleMapsReviews,
  getShiftRank,
} from './bangaloreCopy';

export interface EndScreenProps {
  state: GameState;
  onPlayAgain: () => void;
}

export const EndScreen: React.FC<EndScreenProps> = ({ state, onPlayAgain }) => {
  const [copied, setCopied] = useState(false);
  const won = isShiftWon(state);
  const rank = getShiftRank(state);
  const reviews = generateGoogleMapsReviews(state);

  function handleCopyReceipt(): void {
    const text = formatReceiptText(state);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  const summaryRows: Array<{ label: string; value: string }> = [
    {
      label: 'Shift Revenue',
      value: `INR ${state.revenueInr.toLocaleString('en-IN')} / ${SHIFT_CONFIG.TARGET_REVENUE_INR.toLocaleString('en-IN')}`,
    },
    {
      label: 'Google Maps Rating',
      value: `${state.rating.toFixed(2)} / 5.00 (Min ${SHIFT_CONFIG.MIN_WIN_RATING.toFixed(1)})`,
    },
    {
      label: 'Scooter Deliveries Completed',
      value: String(state.stats.deliveriesCompleted),
    },
    {
      label: 'Walk-in Customers Served',
      value: String(state.stats.walkInsServed),
    },
    {
      label: 'Eclairs INR 2 Changes Given',
      value: String(state.stats.toffeeChangesGiven),
    },
    {
      label: 'Chaos Events Resolved',
      value: String(state.stats.eventsResolved),
    },
    {
      label: 'Expired Orders / Walkouts',
      value: String(state.stats.ordersExpired),
    },
  ];

  return (
    <div className="fixed inset-0 z-30 bg-midnight text-parchment flex items-center justify-center p-4 md:p-6 overflow-y-auto">
      <section className="w-full max-w-2xl bg-parchment text-midnight border border-border rounded-[10px] p-5 md:p-7 space-y-5">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <MosaicMark size={40} />
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-midnight">
                NAMMA MART INDIRANAGAR RECEIPT
              </p>
              <h2 className="nm-heading text-xl text-midnight">End-of-Shift Ledger</h2>
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wider text-parchment ${
              won ? 'bg-forest' : 'bg-oxblood'
            }`}
          >
            {won ? 'SHIFT TARGET MET' : 'TARGET MISSED'}
          </span>
        </header>

        <div className="border border-border rounded-[10px] bg-midnight text-parchment px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <p className="nm-eyebrow">KIRANA RANK</p>
            <p className="nm-heading text-base text-parchment">{rank.title}</p>
          </div>
          <p className="text-xs text-muted">{rank.subtitle}</p>
        </div>

        <div className="border border-border rounded-[10px] divide-y divide-border overflow-hidden">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="px-3.5 py-2 flex items-center justify-between gap-4 text-sm"
            >
              <span className="text-midnight">{row.label}</span>
              <span className="nm-numeral font-semibold text-midnight">{row.value}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-midnight">
            Latest Google Maps Reviews
          </p>
          <div className="border border-border rounded-[10px] divide-y divide-border overflow-hidden">
            {reviews.map((review) => (
              <article key={review.id} className="p-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-mono">
                  <span className="font-semibold text-midnight">
                    {review.author} ({review.neighborhood})
                  </span>
                  <span className="nm-numeral flex items-center gap-1 text-midnight">
                    <Star className="w-3.5 h-3.5 text-terracotta" strokeWidth={1.75} />
                    {review.stars}.0
                  </span>
                </div>
                <p className="text-xs md:text-sm text-midnight leading-relaxed">
                  {review.text}
                </p>
              </article>
            ))}
          </div>
        </div>

        <footer className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border pt-4">
          <span className="font-mono text-xs text-midnight">
            THANK YOU FOR SERVING INDIRANAGAR
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyReceipt}
              className="px-4 py-2.5 bg-midnight text-parchment border border-midnight rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-surface transition-colors duration-150 cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
              ) : (
                <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
              )}
              {copied ? 'Copied' : 'Copy Receipt'}
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-5 py-2.5 bg-terracotta text-parchment border border-midnight rounded-[4px] font-mono text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-oxblood transition-colors duration-150 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
              Play Again
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
};
