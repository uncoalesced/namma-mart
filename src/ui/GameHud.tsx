// Engineered by uncoalesced
import React from 'react';
import {
  AlertTriangle,
  Bike,
  Box,
  Clock,
  Coffee,
  Package,
  Star,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameState, SHIFT_CONFIG } from '../types/contracts';
import { getEventMetadata } from '../core/events';
import { getLowStockItems } from '../core/items';

export interface GameHudProps {
  state: GameState;
  isMuted: boolean;
  onToggleMute: () => void;
  onTriggerCoffeeBoost: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  state,
  isMuted,
  onToggleMute,
  onTriggerCoffeeBoost,
}) => {
  const revenuePct = Math.min(
    100,
    Math.round((state.revenueInr / SHIFT_CONFIG.TARGET_REVENUE_INR) * 100)
  );
  const revenueMet = state.revenueInr >= SHIFT_CONFIG.TARGET_REVENUE_INR;
  const ratingLow = state.rating < SHIFT_CONFIG.MIN_WIN_RATING;
  const timerUrgent = state.timerSec <= 15;
  const coffeeActive = state.coffeeBoostSec > 0;
  const eventMeta = getEventMetadata(state.activeEvent);
  const lowStockCount = getLowStockItems(state.shelfStock, 1).length;
  const openTickets = state.deliveryTickets.filter(
    (o) => o.status === 'packing' || o.status === 'ready_for_scooter'
  );
  const hasReadyTicket = openTickets.some((o) => o.status === 'ready_for_scooter');

  return (
    <div className="fixed inset-x-0 top-0 z-20 pointer-events-none">
      <header className="pointer-events-auto bg-midnight border-b border-border px-3 md:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 md:gap-4">
          <div
            className={`px-2.5 py-1.5 rounded-[4px] border flex items-center gap-1.5 ${
              timerUrgent
                ? 'bg-oxblood border-parchment text-parchment'
                : 'bg-surface border-border text-parchment'
            }`}
            aria-label="Shift Timer"
          >
            <Clock className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className="nm-numeral text-sm md:text-base font-semibold">
              {Math.ceil(state.timerSec)}s
            </span>
          </div>

          <div className="bg-surface border border-border rounded-[4px] px-3 py-1.5 min-w-[190px]">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <span className="text-muted">REVENUE</span>
              <span className="nm-numeral text-parchment font-semibold">
                INR {state.revenueInr.toLocaleString('en-IN')} /{' '}
                {SHIFT_CONFIG.TARGET_REVENUE_INR.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full bg-midnight border border-border rounded-[4px] overflow-hidden">
              <div
                className={`h-full transition-all duration-150 ${
                  revenueMet ? 'bg-forest' : 'bg-terracotta'
                }`}
                style={{ width: `${revenuePct}%` }}
              />
            </div>
          </div>

          <div
            className={`px-2.5 py-1.5 rounded-[4px] border flex items-center gap-1.5 ${
              ratingLow
                ? 'bg-oxblood border-parchment text-parchment'
                : 'bg-surface border-border text-parchment'
            }`}
            aria-label="Google Maps Rating"
          >
            <Star className="w-4 h-4 text-parchment shrink-0" strokeWidth={1.75} />
            <span className="nm-numeral text-sm font-semibold">
              {state.rating.toFixed(1)} / 5.0
            </span>
          </div>

          <div
            className={`px-2.5 py-1.5 rounded-[4px] border flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider ${
              state.player.zone === 'street'
                ? 'bg-terracotta border-parchment text-parchment'
                : 'bg-forest border-parchment text-parchment'
            }`}
          >
            {state.player.zone === 'street' ? (
              <Bike className="w-3.5 h-3.5" strokeWidth={1.75} />
            ) : (
              <Store className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
            <span>{state.player.zone === 'street' ? 'STREET' : 'STORE'}</span>
          </div>

          {lowStockCount > 0 && (
            <div
              className="px-2.5 py-1.5 rounded-[4px] border border-parchment bg-oxblood text-parchment flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider"
              aria-label="Low Stock Alert"
            >
              <Package className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span className="nm-numeral">LOW STOCK: {lowStockCount}</span>
            </div>
          )}

          {openTickets.length > 0 && (
            <div
              className={`px-2.5 py-1.5 rounded-[4px] border flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider ${
                hasReadyTicket
                  ? 'bg-terracotta border-parchment text-parchment'
                  : 'bg-surface border-border text-parchment'
              }`}
              aria-label="Active Delivery Tickets"
            >
              <Box className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span className="nm-numeral">
                TICKETS: {openTickets.length}
                {hasReadyTicket ? ' (READY)' : ''}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTriggerCoffeeBoost}
            disabled={coffeeActive}
            className={`px-3 py-1.5 rounded-[4px] border font-mono text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-150 ${
              coffeeActive
                ? 'bg-forest border-parchment text-parchment cursor-default'
                : 'bg-terracotta border-parchment text-parchment hover:bg-oxblood cursor-pointer'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" strokeWidth={1.75} />
            {coffeeActive ? (
              <span className="nm-numeral">
                COFFEE BOOST {Math.ceil(state.coffeeBoostSec)}s
              </span>
            ) : (
              <span>Filter Coffee Rush</span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            className="px-2.5 py-1.5 rounded-[4px] border border-border bg-surface text-parchment hover:border-parchment transition-colors duration-150 cursor-pointer flex items-center gap-1.5 font-mono text-xs"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 text-muted" strokeWidth={1.75} />
            ) : (
              <Volume2 className="w-4 h-4 text-parchment" strokeWidth={1.75} />
            )}
            <span className="hidden sm:inline">{isMuted ? 'MUTED' : 'AUDIO'}</span>
          </button>
        </div>
      </header>

      {state.activeEvent !== 'NONE' && (
        <div
          role="alert"
          className="pointer-events-auto bg-oxblood border-b border-parchment text-parchment px-4 py-2 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className="nm-heading text-xs md:text-sm uppercase tracking-wider">
              {eventMeta.title}
            </span>
            <span className="text-xs md:text-sm text-parchment">
              | {eventMeta.subtitle}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="text-parchment">{eventMeta.actionHint}</span>
            <span className="nm-numeral px-2 py-0.5 rounded-[4px] bg-midnight border border-parchment">
              {Math.ceil(state.eventTimeRemainingSec)}s
            </span>
          </div>
        </div>
      )}

      {state.feedbackQueue.length > 0 && (
        <div className="fixed left-4 bottom-4 z-20 flex flex-col gap-1.5 max-w-sm pointer-events-none">
          {state.feedbackQueue.map((item) => {
            const toneClass =
              item.tone === 'alert'
                ? 'bg-oxblood border-parchment text-parchment'
                : item.tone === 'warning'
                ? 'bg-terracotta border-parchment text-parchment'
                : 'bg-midnight border-border text-parchment';
            return (
              <div
                key={item.id}
                className={`px-3 py-1.5 rounded-[4px] border text-xs font-mono ${toneClass}`}
              >
                {item.text}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
