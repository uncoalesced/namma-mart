// Engineered by uncoalesced
import {
  DeliveryOrder,
  ECLAIRS_VALUE_INR,
  FloatingFeedback,
  GameAction,
  GameState,
  ItemId,
  PlayerTransform,
  QualityMode,
  SHIFT_CONFIG,
  WalkInCustomer,
} from '../types/contracts';
import {
  CARRY_BAG_FEE_INR,
  EVENT_DURATION_SEC,
  ROUTER_REBOOT_MASH_STEP,
  UPI_FREEZE_DURATION_SEC,
  createRainSurgeOrder,
  getPatienceDrainMultiplier,
  shouldTriggerChaosEvent,
} from './events';
import {
  calculateItemsTotalInr,
  consumeShelfItem,
  createInitialShelfStock,
  isShelfEmpty,
  restockShelfItem,
} from './items';

export const WALKIN_RUSH_MARGIN_INR = 180;
export const TOFFEE_GOODWILL_BONUS_INR = 18;
export const COFFEE_BOOST_DURATION_SEC = 8;
export const COFFEE_DELIVERY_BONUS_INR = 100;

interface WalkInTemplate {
  name: string;
  items: ItemId[];
  needsToffeeChange: boolean;
  patienceSec: number;
  dialogue: string;
}

interface DeliveryTemplate {
  platform: DeliveryOrder['platform'];
  customerArea: string;
  items: ItemId[];
  dropoffDistanceM: number;
  payoutInr: number;
}

const WALKIN_TEMPLATES: readonly WalkInTemplate[] = [
  {
    name: 'Karthik (12th Main)',
    items: ['nandini_milk', 'maggi_masala'],
    needsToffeeChange: true,
    patienceSec: 28,
    dialogue: 'Anna, INR 2 change illa, take Eclairs',
  },
  {
    name: 'Megha (CMH Road)',
    items: ['filter_coffee', 'tender_coconut'],
    needsToffeeChange: false,
    patienceSec: 26,
    dialogue: 'Fast maadi, Silk Board traffic!',
  },
  {
    name: 'Rohan (Domlur Flyover)',
    items: ['lays_magic', 'nandini_milk', 'maggi_masala'],
    needsToffeeChange: true,
    patienceSec: 30,
    dialogue: 'Carry bag INR 5 extra na?!',
  },
  {
    name: 'Ananya (Defence Colony)',
    items: ['filter_coffee', 'lays_magic'],
    needsToffeeChange: false,
    patienceSec: 25,
    dialogue: 'Filter coffee kudidhu speed up maadi!',
  },
];

const DELIVERY_TEMPLATES: readonly DeliveryTemplate[] = [
  {
    platform: 'Blinkit',
    customerArea: 'Indiranagar 12th Main',
    items: ['nandini_milk', 'lays_magic'],
    dropoffDistanceM: 80,
    payoutInr: 580,
  },
  {
    platform: 'Zepto',
    customerArea: 'Domlur Ring Road',
    items: ['maggi_masala', 'tender_coconut'],
    dropoffDistanceM: 120,
    payoutInr: 680,
  },
  {
    platform: 'Instamart',
    customerArea: 'Ejipura Signal',
    items: ['filter_coffee', 'nandini_milk'],
    dropoffDistanceM: 150,
    payoutInr: 760,
  },
  {
    platform: 'Zepto',
    customerArea: 'Silk Board Junction',
    items: ['filter_coffee', 'maggi_masala', 'lays_magic'],
    dropoffDistanceM: 175,
    payoutInr: 890,
  },
];

function clampRating(value: number): number {
  const clamped = Math.max(1.0, Math.min(5.0, value));
  return Math.round(clamped * 100) / 100;
}

function roundTime(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function countOccurrences(list: readonly ItemId[], target: ItemId): number {
  let count = 0;
  for (const item of list) {
    if (item === target) count += 1;
  }
  return count;
}

function createWalkInCustomer(sequence: number): WalkInCustomer {
  const tpl = WALKIN_TEMPLATES[(sequence - 1) % WALKIN_TEMPLATES.length];
  return {
    id: `WI-${String(sequence).padStart(3, '0')}`,
    name: tpl.name,
    items: [...tpl.items],
    scannedItems: [],
    needsToffeeChange: tpl.needsToffeeChange,
    toffeeGiven: false,
    patienceSec: tpl.patienceSec,
    maxPatienceSec: tpl.patienceSec,
    dialogue: tpl.dialogue,
  };
}

function createDeliveryOrder(sequence: number): DeliveryOrder {
  const tpl = DELIVERY_TEMPLATES[(sequence - 1) % DELIVERY_TEMPLATES.length];
  return {
    id: `ORD-${String(sequence).padStart(3, '0')}`,
    platform: tpl.platform,
    customerArea: tpl.customerArea,
    items: [...tpl.items],
    packedItems: [],
    prepTimerSec: SHIFT_CONFIG.DELIVERY_PREP_SEC,
    maxPrepTimerSec: SHIFT_CONFIG.DELIVERY_PREP_SEC,
    dropoffDistanceM: tpl.dropoffDistanceM,
    payoutInr: tpl.payoutInr,
    status: 'packing',
  };
}

function appendFeedback(
  queue: readonly FloatingFeedback[],
  text: string,
  tone: FloatingFeedback['tone'],
  elapsedSec: number
): FloatingFeedback[] {
  const next: FloatingFeedback = {
    id: `fb-${Math.round(elapsedSec * 100)}-${queue.length + 1}`,
    text,
    tone,
    createdAtElapsedSec: elapsedSec,
  };
  return [...queue, next].slice(-4);
}

function createInitialPlayer(): PlayerTransform {
  return {
    x: 0,
    z: -2,
    yaw: 0,
    zone: 'store',
    speed: 0,
    carryingItem: null,
    carryingOrderId: null,
    nearbyStation: null,
  };
}

export function calculateWalkInPayout(customer: WalkInCustomer): number {
  const basketInr = calculateItemsTotalInr(customer.items);
  const toffeeBonus =
    customer.needsToffeeChange && customer.toffeeGiven
      ? ECLAIRS_VALUE_INR + TOFFEE_GOODWILL_BONUS_INR
      : 0;
  return basketInr + WALKIN_RUSH_MARGIN_INR + toffeeBonus;
}

export function isShiftWon(state: Pick<GameState, 'revenueInr' | 'rating'>): boolean {
  return (
    state.revenueInr >= SHIFT_CONFIG.TARGET_REVENUE_INR &&
    state.rating >= SHIFT_CONFIG.MIN_WIN_RATING
  );
}

export function createInitialState(qualityMode: QualityMode = 'low-spec'): GameState {
  return {
    phase: 'lobby',
    qualityMode,
    timerSec: SHIFT_CONFIG.SHIFT_DURATION_SEC,
    elapsedSec: 0,
    revenueInr: 0,
    rating: 5.0,
    shelfStock: createInitialShelfStock(),
    walkInQueue: [createWalkInCustomer(1), createWalkInCustomer(2)],
    deliveryTickets: [createDeliveryOrder(1)],
    activeOrderId: null,
    activeEvent: 'NONE',
    eventTimeRemainingSec: 0,
    upiFrozenSec: 0,
    routerRebootProgress: 0,
    carryBagDisputeActive: false,
    spillActive: false,
    coffeeBoostSec: 0,
    player: createInitialPlayer(),
    feedbackQueue: [],
    stats: {
      walkInsServed: 0,
      deliveriesCompleted: 0,
      ordersExpired: 0,
      toffeeChangesGiven: 0,
      eventsResolved: 0,
      scooterCollisions: 0,
    },
  };
}

function handleTick(state: GameState, dtSec: number): GameState {
  if (state.phase !== 'playing' || dtSec <= 0) {
    return state;
  }

  const dt = Math.min(dtSec, state.timerSec);
  const prevElapsed = state.elapsedSec;
  const nextElapsed = roundTime(prevElapsed + dt);
  const nextTimer = Math.max(0, roundTime(state.timerSec - dt));

  let rating = state.rating;
  let ordersExpired = state.stats.ordersExpired;
  let feedbackQueue = state.feedbackQueue.filter(
    (entry) => nextElapsed - entry.createdAtElapsedSec <= 4
  );

  let activeEvent = state.activeEvent;
  let eventTimeRemainingSec = Math.max(0, roundTime(state.eventTimeRemainingSec - dt));
  let upiFrozenSec = Math.max(0, roundTime(state.upiFrozenSec - dt));
  let routerRebootProgress = upiFrozenSec === 0 ? 0 : state.routerRebootProgress;
  let carryBagDisputeActive = state.carryBagDisputeActive;
  let spillActive = state.spillActive;
  const coffeeBoostSec = Math.max(0, roundTime(state.coffeeBoostSec - dt));

  if (eventTimeRemainingSec === 0 && activeEvent !== 'NONE') {
    activeEvent = 'NONE';
    carryBagDisputeActive = false;
  }

  // Drain walk-in patience using current event multiplier (2x during SILK_BOARD_RUSH)
  const patienceMultiplier = getPatienceDrainMultiplier(activeEvent);
  const survivingWalkIns: WalkInCustomer[] = [];
  for (const customer of state.walkInQueue) {
    const nextPatience = roundTime(customer.patienceSec - dt * patienceMultiplier);
    if (nextPatience <= 0) {
      rating = clampRating(rating - 0.35);
      ordersExpired += 1;
      feedbackQueue = appendFeedback(
        feedbackQueue,
        `${customer.name} walked out! -0.35 stars`,
        'alert',
        nextElapsed
      );
    } else {
      survivingWalkIns.push({
        ...customer,
        patienceSec: nextPatience,
      });
    }
  }

  // Drain prep timer on packing delivery tickets
  const updatedTickets: DeliveryOrder[] = state.deliveryTickets.map((order) => {
    if (order.status !== 'packing') {
      return order;
    }
    const nextPrep = roundTime(order.prepTimerSec - dt);
    if (nextPrep <= 0) {
      rating = clampRating(rating - 0.4);
      ordersExpired += 1;
      feedbackQueue = appendFeedback(
        feedbackQueue,
        `${order.platform} ${order.id} expired! -0.40 stars`,
        'alert',
        nextElapsed
      );
      return {
        ...order,
        prepTimerSec: 0,
        status: 'expired',
      };
    }
    return {
      ...order,
      prepTimerSec: nextPrep,
    };
  });

  // Trigger scheduled 20s chaos event
  const triggeredEvent = shouldTriggerChaosEvent(prevElapsed, nextElapsed);
  if (triggeredEvent !== null) {
    activeEvent = triggeredEvent;
    eventTimeRemainingSec = EVENT_DURATION_SEC[triggeredEvent];
    if (triggeredEvent === 'UPI_DOWN') {
      upiFrozenSec = UPI_FREEZE_DURATION_SEC;
      routerRebootProgress = 0;
      feedbackQueue = appendFeedback(
        feedbackQueue,
        'UPI server down! Reboot router at Manager Desk',
        'alert',
        nextElapsed
      );
    } else if (triggeredEvent === 'RAIN_SURGE') {
      spillActive = true;
      updatedTickets.push(createRainSurgeOrder(updatedTickets.length + 1));
      feedbackQueue = appendFeedback(
        feedbackQueue,
        'Rain surge! Maggi and Filter Coffee ticket incoming',
        'alert',
        nextElapsed
      );
    } else if (triggeredEvent === 'SILK_BOARD_RUSH') {
      carryBagDisputeActive = true;
      feedbackQueue = appendFeedback(
        feedbackQueue,
        'Silk Board rush! 2x patience drain and INR 5 bag dispute',
        'alert',
        nextElapsed
      );
    }
  }

  // Deterministic walk-in replenish every 12s or when queue empties
  const prevWalkInBucket = Math.floor(prevElapsed / 12);
  const nextWalkInBucket = Math.floor(nextElapsed / 12);
  if (
    nextTimer > 0 &&
    survivingWalkIns.length < 3 &&
    (survivingWalkIns.length === 0 || nextWalkInBucket > prevWalkInBucket)
  ) {
    const nextSeq = state.stats.walkInsServed + survivingWalkIns.length + ordersExpired + 1;
    survivingWalkIns.push(createWalkInCustomer(nextSeq));
  }

  // Deterministic delivery ticket replenish every 18s
  const prevDeliveryBucket = Math.floor(prevElapsed / 18);
  const nextDeliveryBucket = Math.floor(nextElapsed / 18);
  const openTicketsCount = updatedTickets.filter(
    (o) => o.status === 'packing' || o.status === 'ready_for_scooter'
  ).length;
  if (nextTimer > 0 && openTicketsCount < 3 && nextDeliveryBucket > prevDeliveryBucket) {
    updatedTickets.push(createDeliveryOrder(updatedTickets.length + 1));
  }

  const nextPhase = nextTimer <= 0 ? 'ended' : state.phase;

  return {
    ...state,
    phase: nextPhase,
    timerSec: nextTimer,
    elapsedSec: nextElapsed,
    rating,
    walkInQueue: survivingWalkIns,
    deliveryTickets: updatedTickets,
    activeEvent,
    eventTimeRemainingSec,
    upiFrozenSec,
    routerRebootProgress,
    carryBagDisputeActive,
    spillActive,
    coffeeBoostSec,
    feedbackQueue,
    stats: {
      ...state.stats,
      ordersExpired,
    },
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_SHIFT': {
      const fresh = createInitialState(action.qualityMode ?? state.qualityMode);
      return {
        ...fresh,
        phase: 'playing',
        feedbackQueue: appendFeedback(
          [],
          'Shift started! Hit INR 6,500 above 3.5 stars',
          'positive',
          0
        ),
      };
    }

    case 'RESET_SHIFT': {
      return createInitialState(state.qualityMode);
    }

    case 'SET_QUALITY_MODE': {
      return {
        ...state,
        qualityMode: action.qualityMode,
      };
    }

    case 'TICK': {
      return handleTick(state, action.dtSec);
    }

    case 'SYNC_PLAYER_TRANSFORM': {
      return {
        ...state,
        player: {
          ...state.player,
          ...action.transform,
        },
      };
    }

    case 'PICKUP_CRATE': {
      return {
        ...state,
        player: {
          ...state.player,
          carryingItem: action.itemId,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Picked up ${action.itemId} crate`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'RESTOCK_SHELF': {
      const nextStock = restockShelfItem(state.shelfStock, action.itemId);
      const nextCarrying =
        state.player.carryingItem === action.itemId ? null : state.player.carryingItem;
      return {
        ...state,
        shelfStock: nextStock,
        player: {
          ...state.player,
          carryingItem: nextCarrying,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Restocked ${action.itemId} shelf to ${SHIFT_CONFIG.MAX_SHELF_STOCK}`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'SCAN_WALKIN_ITEM': {
      if (state.walkInQueue.length === 0) {
        return state;
      }
      const [front, ...rest] = state.walkInQueue;
      const neededCount = countOccurrences(front.items, action.itemId);
      const scannedCount = countOccurrences(front.scannedItems, action.itemId);
      if (scannedCount >= neededCount) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Item already scanned for this customer',
            'warning',
            state.elapsedSec
          ),
        };
      }
      if (isShelfEmpty(state.shelfStock, action.itemId)) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Shelf empty! Restock before scanning',
            'warning',
            state.elapsedSec
          ),
        };
      }
      const updatedFront: WalkInCustomer = {
        ...front,
        scannedItems: [...front.scannedItems, action.itemId],
      };
      return {
        ...state,
        shelfStock: consumeShelfItem(state.shelfStock, action.itemId),
        walkInQueue: [updatedFront, ...rest],
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Scanned ${action.itemId}`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'GIVE_TOFFEE_CHANGE': {
      if (state.walkInQueue.length === 0) {
        return state;
      }
      const [front, ...rest] = state.walkInQueue;
      if (!front.needsToffeeChange || front.toffeeGiven) {
        return state;
      }
      const updatedFront: WalkInCustomer = {
        ...front,
        toffeeGiven: true,
      };
      return {
        ...state,
        walkInQueue: [updatedFront, ...rest],
        stats: {
          ...state.stats,
          toffeeChangesGiven: state.stats.toffeeChangesGiven + 1,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Gave Eclairs for INR ${ECLAIRS_VALUE_INR} change`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'COMPLETE_WALKIN_PAYMENT': {
      if (state.walkInQueue.length === 0) {
        return state;
      }
      if (state.upiFrozenSec > 0) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'UPI QR frozen! Mash Reboot Router first',
            'alert',
            state.elapsedSec
          ),
        };
      }
      const [front, ...rest] = state.walkInQueue;
      if (front.scannedItems.length < front.items.length) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Scan all basket items before checkout',
            'warning',
            state.elapsedSec
          ),
        };
      }
      if (front.needsToffeeChange && !front.toffeeGiven) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Give INR 2 Eclairs change before closing bill',
            'warning',
            state.elapsedSec
          ),
        };
      }
      const payout = calculateWalkInPayout(front);
      return {
        ...state,
        revenueInr: state.revenueInr + payout,
        rating: clampRating(state.rating + 0.08),
        walkInQueue: rest,
        stats: {
          ...state.stats,
          walkInsServed: state.stats.walkInsServed + 1,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Walk-in billed: +INR ${payout}`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'PACK_ORDER_ITEM': {
      const targetIndex = state.deliveryTickets.findIndex(
        (order) => order.id === action.orderId && order.status === 'packing'
      );
      if (targetIndex === -1) {
        return state;
      }
      const order = state.deliveryTickets[targetIndex];
      const neededCount = countOccurrences(order.items, action.itemId);
      const packedCount = countOccurrences(order.packedItems, action.itemId);
      if (packedCount >= neededCount) {
        return state;
      }
      if (isShelfEmpty(state.shelfStock, action.itemId)) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Shelf empty! Restock before packing',
            'warning',
            state.elapsedSec
          ),
        };
      }
      const nextPacked = [...order.packedItems, action.itemId];
      const isReady = nextPacked.length >= order.items.length;
      const updatedOrder: DeliveryOrder = {
        ...order,
        packedItems: nextPacked,
        status: isReady ? 'ready_for_scooter' : 'packing',
      };
      const nextTickets = [...state.deliveryTickets];
      nextTickets[targetIndex] = updatedOrder;
      return {
        ...state,
        shelfStock: consumeShelfItem(state.shelfStock, action.itemId),
        deliveryTickets: nextTickets,
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          isReady
            ? `${order.platform} ${order.id} ready for scooter!`
            : `Packed ${action.itemId} into ${order.id}`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'MOUNT_SCOOTER': {
      const readyOrder = action.orderId
        ? state.deliveryTickets.find(
            (o) => o.id === action.orderId && o.status === 'ready_for_scooter'
          )
        : state.deliveryTickets.find((o) => o.status === 'ready_for_scooter');

      if (!readyOrder) {
        return {
          ...state,
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Pack a delivery ticket before mounting scooter',
            'warning',
            state.elapsedSec
          ),
        };
      }

      const nextTickets: DeliveryOrder[] = state.deliveryTickets.map((order) =>
        order.id === readyOrder.id ? { ...order, status: 'en_route' } : order
      );

      return {
        ...state,
        deliveryTickets: nextTickets,
        activeOrderId: readyOrder.id,
        player: {
          ...state.player,
          x: 0,
          z: 2,
          yaw: 0,
          zone: 'street',
          carryingOrderId: readyOrder.id,
          nearbyStation: null,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Riding to ${readyOrder.customerArea} (${readyOrder.dropoffDistanceM}m)`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'COMPLETE_STREET_DELIVERY': {
      const targetIndex = state.deliveryTickets.findIndex(
        (order) => order.id === action.orderId && order.status === 'en_route'
      );
      if (targetIndex === -1) {
        return state;
      }
      const order = state.deliveryTickets[targetIndex];
      const boostBonus = state.coffeeBoostSec > 0 ? COFFEE_DELIVERY_BONUS_INR : 0;
      const totalPayout = order.payoutInr + boostBonus;

      const nextTickets = [...state.deliveryTickets];
      nextTickets[targetIndex] = {
        ...order,
        status: 'delivered',
      };

      return {
        ...state,
        revenueInr: state.revenueInr + totalPayout,
        rating: clampRating(state.rating + 0.15),
        deliveryTickets: nextTickets,
        activeOrderId: state.activeOrderId === order.id ? null : state.activeOrderId,
        player: {
          ...state.player,
          carryingOrderId:
            state.player.carryingOrderId === order.id ? null : state.player.carryingOrderId,
        },
        stats: {
          ...state.stats,
          deliveriesCompleted: state.stats.deliveriesCompleted + 1,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `${order.platform} delivered! +INR ${totalPayout}`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'RETURN_TO_STORE': {
      return {
        ...state,
        player: {
          ...state.player,
          x: 0,
          z: -1,
          yaw: Math.PI,
          zone: 'store',
          speed: 0,
          nearbyStation: 'scooter_dock',
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          'Docked scooter back at Namma Mart',
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'MASH_REBOOT_ROUTER': {
      if (state.upiFrozenSec <= 0 && state.activeEvent !== 'UPI_DOWN') {
        return state;
      }
      const nextProgress = Math.min(100, state.routerRebootProgress + ROUTER_REBOOT_MASH_STEP);
      if (nextProgress >= 100) {
        const clearingUpiEvent = state.activeEvent === 'UPI_DOWN';
        return {
          ...state,
          upiFrozenSec: 0,
          routerRebootProgress: 0,
          activeEvent: clearingUpiEvent ? 'NONE' : state.activeEvent,
          eventTimeRemainingSec: clearingUpiEvent ? 0 : state.eventTimeRemainingSec,
          rating: clampRating(state.rating + 0.1),
          stats: {
            ...state.stats,
            eventsResolved: state.stats.eventsResolved + 1,
          },
          feedbackQueue: appendFeedback(
            state.feedbackQueue,
            'Router rebooted! UPI QR back online',
            'positive',
            state.elapsedSec
          ),
        };
      }
      return {
        ...state,
        routerRebootProgress: nextProgress,
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Rebooting router... ${nextProgress}%`,
          'warning',
          state.elapsedSec
        ),
      };
    }

    case 'SETTLE_CARRY_BAG': {
      if (!state.carryBagDisputeActive) {
        return state;
      }
      return {
        ...state,
        carryBagDisputeActive: false,
        revenueInr: state.revenueInr + CARRY_BAG_FEE_INR,
        stats: {
          ...state.stats,
          eventsResolved: state.stats.eventsResolved + 1,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Carry bag dispute settled (+INR ${CARRY_BAG_FEE_INR})`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'SWEEP_SPILL': {
      if (!state.spillActive) {
        return state;
      }
      return {
        ...state,
        spillActive: false,
        stats: {
          ...state.stats,
          eventsResolved: state.stats.eventsResolved + 1,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          'Store floor spill swept clean',
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'TRIGGER_COFFEE_BOOST': {
      if (state.coffeeBoostSec > 0) {
        return state;
      }
      return {
        ...state,
        coffeeBoostSec: COFFEE_BOOST_DURATION_SEC,
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          `Filter Coffee Rush active for ${COFFEE_BOOST_DURATION_SEC}s`,
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'SCOOTER_HORN': {
      return {
        ...state,
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          'Horn! Clearing Indiranagar lane',
          'positive',
          state.elapsedSec
        ),
      };
    }

    case 'SCOOTER_COLLISION': {
      return {
        ...state,
        rating: clampRating(state.rating - 0.2),
        stats: {
          ...state.stats,
          scooterCollisions: state.stats.scooterCollisions + 1,
        },
        feedbackQueue: appendFeedback(
          state.feedbackQueue,
          'Silk Board traffic scrape! -0.20 stars',
          'alert',
          state.elapsedSec
        ),
      };
    }

    default: {
      const exhaustiveCheck: never = action;
      return exhaustiveCheck;
    }
  }
}
