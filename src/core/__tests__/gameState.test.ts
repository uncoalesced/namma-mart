// Engineered by uncoalesced
import { describe, expect, it, vi } from 'vitest';
import {
  COFFEE_DELIVERY_BONUS_INR,
  ITEM_IDS,
  ITEM_LIST,
  LocalSingleplayerAdapter,
  calculateWalkInPayout,
  createInitialState,
  gameReducer,
  isShiftWon,
} from '../index';
import { createSoundEngine } from '../../audio/sound';
import { SHIFT_CONFIG } from '../../types/contracts';

describe('Namma Mart deterministic game core', () => {
  it('initializes with 90s timer, 5.0 rating, and 5 full shelves', () => {
    const state = createInitialState('low-spec');
    expect(state.phase).toBe('lobby');
    expect(state.qualityMode).toBe('low-spec');
    expect(state.timerSec).toBe(SHIFT_CONFIG.SHIFT_DURATION_SEC);
    expect(state.timerSec).toBe(90);
    expect(state.rating).toBe(5.0);
    expect(state.revenueInr).toBe(0);
    expect(ITEM_LIST).toHaveLength(5);
    for (const itemId of ITEM_IDS) {
      expect(state.shelfStock[itemId]).toBe(SHIFT_CONFIG.MAX_SHELF_STOCK);
      expect(state.shelfStock[itemId]).toBe(5);
    }
    expect(state.walkInQueue.length).toBeGreaterThan(0);
    expect(state.deliveryTickets.length).toBeGreaterThan(0);
  });

  it('handles walk-in scan, Eclairs INR 2 change, and checkout revenue', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
      qualityMode: 'low-spec',
    });
    const firstCustomer = state.walkInQueue[0];
    expect(firstCustomer.needsToffeeChange).toBe(true);

    // Scanning all items decrements shelves
    for (const itemId of firstCustomer.items) {
      state = gameReducer(state, { type: 'SCAN_WALKIN_ITEM', itemId });
    }
    expect(state.walkInQueue[0].scannedItems).toEqual(firstCustomer.items);

    // Checkout blocked until Eclairs change is given
    const blockedBeforeToffee = gameReducer(state, {
      type: 'COMPLETE_WALKIN_PAYMENT',
    });
    expect(blockedBeforeToffee.revenueInr).toBe(0);
    expect(blockedBeforeToffee.stats.walkInsServed).toBe(0);

    // Give Eclairs INR 2 change and complete payment
    state = gameReducer(state, { type: 'GIVE_TOFFEE_CHANGE' });
    expect(state.walkInQueue[0].toffeeGiven).toBe(true);
    expect(state.stats.toffeeChangesGiven).toBe(1);

    const expectedPayout = calculateWalkInPayout(state.walkInQueue[0]);
    state = gameReducer(state, { type: 'COMPLETE_WALKIN_PAYMENT' });

    expect(state.revenueInr).toBe(expectedPayout);
    expect(state.stats.walkInsServed).toBe(1);
    expect(state.walkInQueue[0]?.id).not.toBe(firstCustomer.id);
  });

  it('blocks UPI checkout during UPI_DOWN until MASH_REBOOT_ROUTER clears it', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
    });

    // Advance 20s to trigger UPI_DOWN chaos event
    state = gameReducer(state, { type: 'TICK', dtSec: 20 });
    expect(state.activeEvent).toBe('UPI_DOWN');
    expect(state.upiFrozenSec).toBe(8);

    // Prepare front customer for checkout
    const customer = state.walkInQueue[0];
    for (const itemId of customer.items) {
      state = gameReducer(state, { type: 'SCAN_WALKIN_ITEM', itemId });
    }
    if (customer.needsToffeeChange) {
      state = gameReducer(state, { type: 'GIVE_TOFFEE_CHANGE' });
    }

    // Attempt payment while UPI is frozen
    const frozenAttempt = gameReducer(state, { type: 'COMPLETE_WALKIN_PAYMENT' });
    expect(frozenAttempt.revenueInr).toBe(0);
    expect(frozenAttempt.stats.walkInsServed).toBe(0);

    // Mash reboot router 4 times (25% each -> 100%)
    state = gameReducer(state, { type: 'MASH_REBOOT_ROUTER' });
    expect(state.routerRebootProgress).toBe(25);
    expect(state.upiFrozenSec).toBeGreaterThan(0);

    state = gameReducer(state, { type: 'MASH_REBOOT_ROUTER' });
    state = gameReducer(state, { type: 'MASH_REBOOT_ROUTER' });
    expect(state.routerRebootProgress).toBe(75);

    state = gameReducer(state, { type: 'MASH_REBOOT_ROUTER' });
    expect(state.upiFrozenSec).toBe(0);
    expect(state.routerRebootProgress).toBe(0);
    expect(state.activeEvent).toBe('NONE');
    expect(state.stats.eventsResolved).toBe(1);

    // Payment now succeeds
    state = gameReducer(state, { type: 'COMPLETE_WALKIN_PAYMENT' });
    expect(state.revenueInr).toBeGreaterThan(0);
    expect(state.stats.walkInsServed).toBe(1);
  });

  it('completes 15s delivery packing -> MOUNT_SCOOTER -> COMPLETE_STREET_DELIVERY payout', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
    });
    const order = state.deliveryTickets[0];
    expect(order.prepTimerSec).toBe(15);
    expect(order.status).toBe('packing');

    // Cannot mount scooter before packing completes
    const earlyMount = gameReducer(state, {
      type: 'MOUNT_SCOOTER',
      orderId: order.id,
    });
    expect(earlyMount.player.zone).toBe('store');

    // Pack every item in the delivery ticket
    for (const itemId of order.items) {
      state = gameReducer(state, {
        type: 'PACK_ORDER_ITEM',
        orderId: order.id,
        itemId,
      });
    }
    expect(state.deliveryTickets[0].status).toBe('ready_for_scooter');

    // Mount scooter and transition to street zone
    state = gameReducer(state, {
      type: 'MOUNT_SCOOTER',
      orderId: order.id,
    });
    expect(state.player.zone).toBe('street');
    expect(state.activeOrderId).toBe(order.id);
    expect(state.deliveryTickets[0].status).toBe('en_route');

    // Activate coffee boost for delivery bonus
    state = gameReducer(state, { type: 'TRIGGER_COFFEE_BOOST' });
    expect(state.coffeeBoostSec).toBeGreaterThan(0);

    // Complete delivery on street
    state = gameReducer(state, {
      type: 'COMPLETE_STREET_DELIVERY',
      orderId: order.id,
    });
    expect(state.deliveryTickets[0].status).toBe('delivered');
    expect(state.revenueInr).toBe(order.payoutInr + COFFEE_DELIVERY_BONUS_INR);
    expect(state.stats.deliveriesCompleted).toBe(1);
    expect(state.activeOrderId).toBeNull();

    // Return to store
    state = gameReducer(state, { type: 'RETURN_TO_STORE' });
    expect(state.player.zone).toBe('store');
    expect(state.player.nearbyStation).toBe('scooter_dock');
  });

  it('penalizes rating when a 15s delivery order expires', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
    });
    const initialRating = state.rating;

    state = gameReducer(state, { type: 'TICK', dtSec: 15 });
    expect(state.deliveryTickets[0].status).toBe('expired');
    expect(state.stats.ordersExpired).toBeGreaterThanOrEqual(1);
    expect(state.rating).toBeLessThan(initialRating);
  });

  it('triggers chaos events deterministically at 20s, 40s, and 60s marks', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
    });

    // 20s -> UPI_DOWN
    state = gameReducer(state, { type: 'TICK', dtSec: 20 });
    expect(state.activeEvent).toBe('UPI_DOWN');
    expect(state.upiFrozenSec).toBe(8);

    // 40s -> RAIN_SURGE (Maggi + Filter Coffee surge order + spill)
    state = gameReducer(state, { type: 'TICK', dtSec: 20 });
    expect(state.activeEvent).toBe('RAIN_SURGE');
    expect(state.spillActive).toBe(true);
    const rainOrder = state.deliveryTickets.find((o) => o.id.startsWith('RAIN-'));
    expect(rainOrder).toBeDefined();
    expect(rainOrder?.items).toEqual(['maggi_masala', 'filter_coffee']);

    // Sweep spill
    state = gameReducer(state, { type: 'SWEEP_SPILL' });
    expect(state.spillActive).toBe(false);

    // 60s -> SILK_BOARD_RUSH (2x patience drain + INR 5 carry bag dispute)
    state = gameReducer(state, { type: 'TICK', dtSec: 20 });
    expect(state.activeEvent).toBe('SILK_BOARD_RUSH');
    expect(state.carryBagDisputeActive).toBe(true);

    // Settle carry bag dispute (+INR 5)
    const revBeforeBag = state.revenueInr;
    state = gameReducer(state, { type: 'SETTLE_CARRY_BAG' });
    expect(state.carryBagDisputeActive).toBe(false);
    expect(state.revenueInr).toBe(revBeforeBag + 5);
  });

  it('applies 2x walk-in patience drain during SILK_BOARD_RUSH', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
    });

    // Tick 1s in normal mode -> 1s patience drain
    const normalStartPatience = state.walkInQueue[0].patienceSec;
    state = gameReducer(state, { type: 'TICK', dtSec: 1 });
    expect(state.walkInQueue[0].patienceSec).toBe(normalStartPatience - 1);

    // Fast-forward to 60s to activate SILK_BOARD_RUSH
    state = gameReducer(state, { type: 'TICK', dtSec: 59 });
    expect(state.activeEvent).toBe('SILK_BOARD_RUSH');
    expect(state.walkInQueue.length).toBeGreaterThan(0);

    const rushStartPatience = state.walkInQueue[0].patienceSec;
    state = gameReducer(state, { type: 'TICK', dtSec: 2 });
    expect(state.walkInQueue[0].patienceSec).toBe(rushStartPatience - 4);
  });

  it('handles crate pickup, shelf restock, horn, collision, and player transform sync', () => {
    let state = gameReducer(createInitialState('low-spec'), {
      type: 'START_SHIFT',
    });

    // Consume 1 milk via scan, then restock via crate
    state = gameReducer(state, {
      type: 'SCAN_WALKIN_ITEM',
      itemId: 'nandini_milk',
    });
    expect(state.shelfStock.nandini_milk).toBe(4);

    state = gameReducer(state, {
      type: 'PICKUP_CRATE',
      itemId: 'nandini_milk',
    });
    expect(state.player.carryingItem).toBe('nandini_milk');

    state = gameReducer(state, {
      type: 'RESTOCK_SHELF',
      itemId: 'nandini_milk',
    });
    expect(state.shelfStock.nandini_milk).toBe(5);
    expect(state.player.carryingItem).toBeNull();

    state = gameReducer(state, {
      type: 'SYNC_PLAYER_TRANSFORM',
      transform: { x: -4, z: -3, nearbyStation: 'billing' },
    });
    expect(state.player.nearbyStation).toBe('billing');

    state = gameReducer(state, { type: 'SCOOTER_HORN' });
    state = gameReducer(state, { type: 'SCOOTER_COLLISION' });
    expect(state.stats.scooterCollisions).toBe(1);
    expect(state.rating).toBe(4.8);
  });

  it('evaluates shift win/loss boundary at INR 6,500 and 3.5 stars and ends at 0s', () => {
    expect(isShiftWon({ revenueInr: 6500, rating: 3.5 })).toBe(true);
    expect(isShiftWon({ revenueInr: 6499, rating: 5.0 })).toBe(false);
    expect(isShiftWon({ revenueInr: 7200, rating: 3.49 })).toBe(false);

    let state = gameReducer(createInitialState('gpu'), {
      type: 'START_SHIFT',
      qualityMode: 'gpu',
    });
    state = gameReducer(state, { type: 'TICK', dtSec: 90 });
    expect(state.timerSec).toBe(0);
    expect(state.phase).toBe('ended');

    // Reset returns to lobby
    state = gameReducer(state, { type: 'RESET_SHIFT' });
    expect(state.phase).toBe('lobby');
    expect(state.timerSec).toBe(90);
  });

  it('notifies subscribers via LocalSingleplayerAdapter and cleans up on dispose', () => {
    const adapter = new LocalSingleplayerAdapter('low-spec');
    expect(adapter.mode).toBe('singleplayer');
    expect(adapter.getState().phase).toBe('lobby');

    const listener = vi.fn();
    const unsubscribe = adapter.subscribe(listener);

    adapter.dispatch({ type: 'START_SHIFT', qualityMode: 'low-spec' });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(adapter.getState().phase).toBe('playing');

    unsubscribe();
    adapter.dispatch({ type: 'SCOOTER_HORN' });
    expect(listener).toHaveBeenCalledTimes(1);

    adapter.dispose();
  });

  it('safely runs Web Audio sound engine in headless test environment', () => {
    const sound = createSoundEngine();
    expect(sound.isMuted()).toBe(false);
    expect(() => sound.play('scan_beep')).not.toThrow();
    expect(() => sound.play('upi_chime')).not.toThrow();
    expect(() => sound.play('scooter_horn')).not.toThrow();
    expect(() => sound.play('cash_register')).not.toThrow();
    expect(() => sound.play('router_buzz')).not.toThrow();
    expect(() => sound.play('order_expired')).not.toThrow();
    expect(() => sound.play('coffee_boost')).not.toThrow();

    sound.setMuted(true);
    expect(sound.isMuted()).toBe(true);
    sound.dispose();
  });
});
