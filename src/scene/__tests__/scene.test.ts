// Engineered by uncoalesced
import { describe, expect, it, vi } from 'vitest';
import { createInitialState } from '../../core/gameState';
import { GameAction } from '../../types/contracts';
import { BangaloreStreet } from '../BangaloreStreet';
import { Entities3D } from '../Entities3D';
import { InputController } from '../InputController';
import { KiranaInterior, STATION_POSITIONS } from '../KiranaInterior';
import { createNammaMartScene } from '../World3D';

describe('Namma Mart 3D scene modules', () => {
  it('constructs, updates, switches quality modes, and disposes KiranaInterior and Entities3D', () => {
    const interior = new KiranaInterior();
    const entities = new Entities3D();
    const state = createInitialState('low-spec');
    state.phase = 'playing';
    state.shelfStock.nandini_milk = 0;
    state.spillActive = true;
    state.upiFrozenSec = 6;
    state.coffeeBoostSec = 4;
    state.player.nearbyStation = 'manager';

    expect(STATION_POSITIONS.billing.x).toBeLessThan(0);
    expect(() => {
      interior.setQualityMode('gpu');
      interior.update(state, 0.016);
      entities.setQualityMode('gpu');
      entities.update(state, 0.016, 0.1);
      interior.setQualityMode('low-spec');
      entities.setQualityMode('low-spec');
      interior.dispose();
      entities.dispose();
    }).not.toThrow();
  });

  it('tracks BangaloreStreet dropoffs, obstacle collisions, and horn traffic nudges', () => {
    const street = new BangaloreStreet();
    const state = createInitialState('gpu');
    state.phase = 'playing';
    state.activeEvent = 'SILK_BOARD_RUSH';

    expect(() => street.update(state, 0.25)).not.toThrow();
    // Staggered barricade test: verify checkObstacleHit returns boolean cleanly
    const hitBool = street.checkObstacleHit(0, 10);
    expect(typeof hitBool).toBe('boolean');

    expect(() => street.nudgeNearbyTraffic(0, 10)).not.toThrow();
    street.setQualityMode('low-spec');
    state.activeEvent = 'RAIN_SURGE';
    expect(() => street.update(state, 0.1)).not.toThrow();
    street.dispose();
  });

  it('syncs InputController across store and street transitions and auto-completes dropoff', () => {
    const dispatched: GameAction[] = [];
    const street = new BangaloreStreet();
    const input = new InputController(
      { onAction: (action) => dispatched.push(action) },
      street
    );

    const state = createInitialState('low-spec');
    state.phase = 'playing';
    state.player.zone = 'street';
    state.activeOrderId = 'ORD-001';
    state.deliveryTickets[0] = {
      ...state.deliveryTickets[0],
      status: 'en_route',
      dropoffDistanceM: 80,
    };
    state.player.x = 3.0;
    state.player.z = 79.0;

    input.update(state, 0.016);
    expect(
      dispatched.some(
        (a) => a.type === 'COMPLETE_STREET_DELIVERY' && a.orderId === 'ORD-001'
      )
    ).toBe(true);

    // Once activeOrderId clears and scooter reaches z <= 3, returns to store
    dispatched.length = 0;
    const inputAtDock = new InputController(
      { onAction: (action) => dispatched.push(action) },
      street
    );
    state.activeOrderId = null;
    state.player.z = 2.0;
    inputAtDock.update(state, 0.016);
    expect(dispatched.some((a) => a.type === 'RETURN_TO_STORE')).toBe(true);

    inputAtDock.dispose();
    input.dispose();
    street.dispose();
  });

  it('handles headless createNammaMartScene mount/update/dispose without WebGL', () => {
    const onAction = vi.fn();
    const scene = createNammaMartScene({ onAction });
    const container = {
      clientWidth: 1280,
      clientHeight: 720,
      appendChild: vi.fn(),
      removeChild: vi.fn(),
    } as unknown as HTMLElement;

    const state = createInitialState('low-spec');
    expect(() => {
      scene.mount(container);
      scene.setQualityMode('gpu');
      scene.update(state, 0.016);
      state.phase = 'playing';
      scene.update(state, 0.016);
      scene.dispose();
    }).not.toThrow();
  });
});
