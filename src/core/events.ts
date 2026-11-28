// Engineered by uncoalesced
import {
  ChaosEventType,
  DeliveryOrder,
  SHIFT_CONFIG,
} from '../types/contracts';

export type ActiveChaosEvent = Exclude<ChaosEventType, 'NONE'>;

export const CHAOS_EVENT_SEQUENCE: readonly ActiveChaosEvent[] = [
  'UPI_DOWN',
  'RAIN_SURGE',
  'SILK_BOARD_RUSH',
] as const;

export const UPI_FREEZE_DURATION_SEC = 8;
export const ROUTER_REBOOT_MASH_STEP = 25;
export const CARRY_BAG_FEE_INR = 5;

export const EVENT_DURATION_SEC: Record<ActiveChaosEvent, number> = {
  UPI_DOWN: 12,
  RAIN_SURGE: 14,
  SILK_BOARD_RUSH: 15,
};

export interface ChaosEventMeta {
  title: string;
  subtitle: string;
  actionHint: string;
}

export const CHAOS_EVENT_META: Record<ChaosEventType, ChaosEventMeta> = {
  NONE: {
    title: 'SHIFT STEADY',
    subtitle: 'Indiranagar evening rush under control',
    actionHint: 'Keep shelves stocked and deliveries moving',
  },
  UPI_DOWN: {
    title: 'UPI SERVER DOWN',
    subtitle: 'QR checkout frozen for 8s until router reboots',
    actionHint: 'Mash REBOOT ROUTER at the Manager Desk',
  },
  RAIN_SURGE: {
    title: 'BANGALORE RAIN SURGE',
    subtitle: 'Maggi and Filter Coffee surge order plus wet floor spill',
    actionHint: 'Pack the surge ticket and sweep the spill',
  },
  SILK_BOARD_RUSH: {
    title: 'SILK BOARD RUSH',
    subtitle: '2x walk-in patience drain and INR 5 carry bag dispute',
    actionHint: 'Settle the INR 5 bag fee and serve walk-ins fast',
  },
};

export function getScheduledEventForInterval(intervalIndex: number): ActiveChaosEvent {
  const safeIndex = Math.max(1, intervalIndex);
  return CHAOS_EVENT_SEQUENCE[(safeIndex - 1) % CHAOS_EVENT_SEQUENCE.length];
}

export function shouldTriggerChaosEvent(
  prevElapsedSec: number,
  nextElapsedSec: number
): ActiveChaosEvent | null {
  const interval = SHIFT_CONFIG.EVENT_INTERVAL_SEC;
  const prevBucket = Math.floor(prevElapsedSec / interval);
  const nextBucket = Math.floor(nextElapsedSec / interval);
  if (nextBucket > prevBucket && nextBucket >= 1) {
    return getScheduledEventForInterval(nextBucket);
  }
  return null;
}

export function getPatienceDrainMultiplier(activeEvent: ChaosEventType): number {
  return activeEvent === 'SILK_BOARD_RUSH' ? 2 : 1;
}

export function getEventMetadata(event: ChaosEventType): ChaosEventMeta {
  return CHAOS_EVENT_META[event];
}

export function createRainSurgeOrder(sequenceNumber: number): DeliveryOrder {
  return {
    id: `RAIN-${String(sequenceNumber).padStart(3, '0')}`,
    platform: 'Zepto',
    customerArea: '100ft Road Indiranagar',
    items: ['maggi_masala', 'filter_coffee'],
    packedItems: [],
    prepTimerSec: SHIFT_CONFIG.DELIVERY_PREP_SEC,
    maxPrepTimerSec: SHIFT_CONFIG.DELIVERY_PREP_SEC,
    dropoffDistanceM: 95,
    payoutInr: 620,
    status: 'packing',
  };
}
