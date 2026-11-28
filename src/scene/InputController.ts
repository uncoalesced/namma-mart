// Engineered by uncoalesced
import { STATION_POSITIONS } from './KiranaInterior';
import {
  GameState,
  ItemId,
  SceneCallbacks,
  StationId,
} from '../types/contracts';

const RESTOCK_ORDER: readonly ItemId[] = [
  'nandini_milk',
  'maggi_masala',
  'filter_coffee',
  'lays_magic',
  'tender_coconut',
];

const STORE_MIN_X = -7.2;
const STORE_MAX_X = 7.2;
const STORE_MIN_Z = -11.0;
const STORE_MAX_Z = 2.2;
const STORE_SPEED = 7.5;
const STORE_BOOST_SPEED = 11.5;
const SPILL_X = 1.6;
const SPILL_Z = -4.2;
const SPILL_RADIUS = 1.6;
const SPILL_SPEED_MULT = 0.55;
const STATION_DETECT_RADIUS = 2.8;
const SYNC_POS_EPSILON = 0.02;

const STREET_MIN_X = -4.2;
const STREET_MAX_X = 4.2;
const STREET_MIN_Z = 0;
const STREET_MAX_Z = 190;
const STREET_MAX_SPEED = 28;
const STREET_BOOST_SPEED = 38;
const STREET_LATERAL_SPEED = 9.5;
const STREET_ACCEL = 26;
const STREET_BRAKE = 36;
const STREET_COAST_DECAY = 10;
const COLLISION_COOLDOWN_SEC = 1.2;
const DROPOFF_RADIUS_M = 6.5;
const RETURN_THRESHOLD_Z = 3.0;

export interface StreetCollisionHooks {
  checkObstacleHit(playerX: number, playerZ: number): boolean;
  nudgeNearbyTraffic(playerX: number, playerZ: number): void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function findNextMissingItem(
  required: readonly ItemId[],
  completed: readonly ItemId[]
): ItemId | null {
  const counts = new Map<ItemId, number>();
  for (let i = 0; i < completed.length; i += 1) {
    const id = completed[i];
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (let i = 0; i < required.length; i += 1) {
    const id = required[i];
    const remaining = counts.get(id) ?? 0;
    if (remaining > 0) {
      counts.set(id, remaining - 1);
    } else {
      return id;
    }
  }
  return null;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined') {
    return false;
  }
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export class InputController {
  private readonly callbacks: SceneCallbacks;
  private readonly streetHooks: StreetCollisionHooks;
  private readonly pressedKeys = new Set<string>();

  private attached = false;
  private lastPhase: GameState['phase'] | null = null;
  private lastZone: GameState['player']['zone'] | null = null;

  private x = 0;
  private z = -2;
  private yaw = 0;
  private speed = 0;
  private steerRoll = 0;
  private collisionCooldownSec = 0;

  private pendingInteract = false;
  private pendingHorn = false;
  private pendingCoffee = false;
  private pendingReturn = false;

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (isEditableElement(event.target)) {
      return;
    }
    const code = event.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      event.preventDefault();
    }

    this.pressedKeys.add(code);

    if (event.repeat) {
      return;
    }

    if (code === 'KeyE') {
      this.pendingInteract = true;
    } else if (code === 'Space' || code === 'KeyH') {
      this.pendingHorn = true;
    } else if (code === 'KeyF') {
      this.pendingCoffee = true;
    } else if (code === 'KeyR') {
      this.pendingReturn = true;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private readonly onBlur = (): void => {
    this.pressedKeys.clear();
  };

  constructor(callbacks: SceneCallbacks, streetHooks: StreetCollisionHooks) {
    this.callbacks = callbacks;
    this.streetHooks = streetHooks;
  }

  public attach(): void {
    if (this.attached || typeof window === 'undefined') {
      return;
    }
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.attached = true;
  }

  public update(state: GameState, dtSec: number): { steerRoll: number } {
    const dt = Math.min(Math.max(dtSec, 0), 0.1);

    if (state.phase !== 'playing') {
      this.syncFromPlayer(state);
      this.clearPendingEdges();
      this.lastPhase = state.phase;
      this.lastZone = state.player.zone;
      return { steerRoll: 0 };
    }

    if (this.lastPhase !== 'playing' || state.player.zone !== this.lastZone) {
      this.syncFromPlayer(state);
    }
    this.lastPhase = state.phase;
    this.lastZone = state.player.zone;

    if (this.pendingCoffee) {
      this.pendingCoffee = false;
      this.callbacks.onAction({ type: 'TRIGGER_COFFEE_BOOST' });
    }

    if (this.pendingHorn) {
      this.pendingHorn = false;
      this.callbacks.onAction({ type: 'SCOOTER_HORN' });
      this.streetHooks.nudgeNearbyTraffic(this.x, this.z);
    }

    if (state.player.zone === 'store') {
      this.pendingReturn = false;
      this.updateStoreMode(state, dt);
      return { steerRoll: 0 };
    }

    this.updateStreetMode(state, dt);
    return { steerRoll: this.steerRoll };
  }

  public dispose(): void {
    if (this.attached && typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('blur', this.onBlur);
    }
    this.attached = false;
    this.pressedKeys.clear();
    this.clearPendingEdges();
  }

  private syncFromPlayer(state: GameState): void {
    this.x = state.player.x;
    this.z = state.player.z;
    this.yaw = state.player.yaw;
    this.speed = state.player.speed;
    this.steerRoll = 0;
  }

  private clearPendingEdges(): void {
    this.pendingInteract = false;
    this.pendingHorn = false;
    this.pendingCoffee = false;
    this.pendingReturn = false;
  }

  private isDown(primary: string, secondary?: string): boolean {
    return (
      this.pressedKeys.has(primary) ||
      (secondary !== undefined && this.pressedKeys.has(secondary))
    );
  }

  private updateStoreMode(state: GameState, dt: number): void {
    this.steerRoll = 0;

    let dx = 0;
    let dz = 0;
    if (this.isDown('KeyW', 'ArrowUp')) dz -= 1;
    if (this.isDown('KeyS', 'ArrowDown')) dz += 1;
    if (this.isDown('KeyA', 'ArrowLeft')) dx -= 1;
    if (this.isDown('KeyD', 'ArrowRight')) dx += 1;

    let moveSpeed = state.coffeeBoostSec > 0 ? STORE_BOOST_SPEED : STORE_SPEED;
    if (
      state.spillActive &&
      Math.hypot(this.x - SPILL_X, this.z - SPILL_Z) < SPILL_RADIUS
    ) {
      moveSpeed *= SPILL_SPEED_MULT;
    }

    const len = Math.hypot(dx, dz);
    if (len > 0) {
      const nx = dx / len;
      const nz = dz / len;
      this.x = clamp(this.x + nx * moveSpeed * dt, STORE_MIN_X, STORE_MAX_X);
      this.z = clamp(this.z + nz * moveSpeed * dt, STORE_MIN_Z, STORE_MAX_Z);
      this.yaw = Math.atan2(nx, nz);
      this.speed = moveSpeed;
    } else {
      this.speed = 0;
    }

    const nearbyStation = this.detectNearbyStation();
    const posDelta = Math.hypot(this.x - state.player.x, this.z - state.player.z);
    const stationChanged = nearbyStation !== state.player.nearbyStation;
    const speedChanged = Math.abs(this.speed - state.player.speed) > 0.2;

    if (posDelta > SYNC_POS_EPSILON || stationChanged || speedChanged) {
      this.callbacks.onAction({
        type: 'SYNC_PLAYER_TRANSFORM',
        transform: {
          x: this.x,
          z: this.z,
          yaw: this.yaw,
          speed: this.speed,
          nearbyStation,
        },
      });
    }

    if (this.pendingInteract) {
      this.pendingInteract = false;
      const station = nearbyStation ?? state.player.nearbyStation;
      if (station !== null) {
        this.handleStoreInteract(state, station);
      }
    }
  }

  private detectNearbyStation(): StationId | null {
    let closest: StationId | null = null;
    let bestDist = STATION_DETECT_RADIUS;
    const entries = Object.entries(STATION_POSITIONS) as Array<
      [StationId, { x: number; z: number }]
    >;
    for (let i = 0; i < entries.length; i += 1) {
      const [stationId, pos] = entries[i];
      const dist = Math.hypot(this.x - pos.x, this.z - pos.z);
      if (dist <= bestDist) {
        bestDist = dist;
        closest = stationId;
      }
    }
    return closest;
  }

  private handleStoreInteract(state: GameState, station: StationId): void {
    switch (station) {
      case 'stock': {
        let lowestItem: ItemId | null = null;
        let lowestCount = 5;
        for (let i = 0; i < RESTOCK_ORDER.length; i += 1) {
          const itemId = RESTOCK_ORDER[i];
          const count = state.shelfStock[itemId];
          if (count < lowestCount) {
            lowestCount = count;
            lowestItem = itemId;
          }
        }
        if (lowestItem !== null) {
          this.callbacks.onAction({ type: 'RESTOCK_SHELF', itemId: lowestItem });
        }
        break;
      }

      case 'billing': {
        const front = state.walkInQueue[0];
        if (!front) {
          break;
        }
        if (front.scannedItems.length < front.items.length) {
          const nextItem = findNextMissingItem(front.items, front.scannedItems);
          if (nextItem !== null) {
            this.callbacks.onAction({ type: 'SCAN_WALKIN_ITEM', itemId: nextItem });
          }
        } else if (front.needsToffeeChange && !front.toffeeGiven) {
          this.callbacks.onAction({ type: 'GIVE_TOFFEE_CHANGE' });
        } else {
          this.callbacks.onAction({ type: 'COMPLETE_WALKIN_PAYMENT' });
        }
        break;
      }

      case 'packing': {
        const packingOrder = state.deliveryTickets.find((o) => o.status === 'packing');
        if (packingOrder) {
          const nextItem = findNextMissingItem(
            packingOrder.items,
            packingOrder.packedItems
          );
          if (nextItem !== null) {
            this.callbacks.onAction({
              type: 'PACK_ORDER_ITEM',
              orderId: packingOrder.id,
              itemId: nextItem,
            });
          }
          break;
        }
        const readyOrder = state.deliveryTickets.find(
          (o) => o.status === 'ready_for_scooter'
        );
        if (readyOrder) {
          this.callbacks.onAction({
            type: 'MOUNT_SCOOTER',
            orderId: readyOrder.id,
          });
        }
        break;
      }

      case 'manager': {
        if (state.upiFrozenSec > 0 || state.activeEvent === 'UPI_DOWN') {
          this.callbacks.onAction({ type: 'MASH_REBOOT_ROUTER' });
        } else if (state.carryBagDisputeActive) {
          this.callbacks.onAction({ type: 'SETTLE_CARRY_BAG' });
        } else if (state.spillActive) {
          this.callbacks.onAction({ type: 'SWEEP_SPILL' });
        } else {
          this.callbacks.onAction({ type: 'TRIGGER_COFFEE_BOOST' });
        }
        break;
      }

      case 'scooter_dock': {
        this.callbacks.onAction({ type: 'MOUNT_SCOOTER' });
        break;
      }
    }
  }

  private updateStreetMode(state: GameState, dt: number): void {
    this.collisionCooldownSec = Math.max(0, this.collisionCooldownSec - dt);

    const maxSpeed =
      state.coffeeBoostSec > 0 ? STREET_BOOST_SPEED : STREET_MAX_SPEED;
    const minSpeed = state.activeOrderId === null ? -14 : 0;

    const accelPressed = this.isDown('KeyW', 'ArrowUp');
    const brakePressed = this.isDown('KeyS', 'ArrowDown');

    if (accelPressed && !brakePressed) {
      this.speed = Math.min(maxSpeed, this.speed + STREET_ACCEL * dt);
    } else if (brakePressed && !accelPressed) {
      this.speed = Math.max(minSpeed, this.speed - STREET_BRAKE * dt);
    } else if (this.speed > 0) {
      this.speed = Math.max(0, this.speed - STREET_COAST_DECAY * dt);
    } else if (this.speed < 0) {
      this.speed = Math.min(0, this.speed + STREET_COAST_DECAY * dt);
    }

    // Chase camera faces +z, so +x is screen-left and -x is screen-right
    let steerInput = 0;
    if (this.isDown('KeyA', 'ArrowLeft')) steerInput += 1;
    if (this.isDown('KeyD', 'ArrowRight')) steerInput -= 1;

    this.x = clamp(
      this.x + steerInput * STREET_LATERAL_SPEED * dt,
      STREET_MIN_X,
      STREET_MAX_X
    );
    this.z = clamp(this.z + this.speed * dt, STREET_MIN_Z, STREET_MAX_Z);

    const targetYaw = steerInput * 0.14;
    const targetRoll = -steerInput * 0.22;
    const blend = 1 - Math.exp(-12 * dt);
    this.yaw += (targetYaw - this.yaw) * blend;
    this.steerRoll += (targetRoll - this.steerRoll) * blend;

    if (
      this.collisionCooldownSec <= 0 &&
      this.speed > 2 &&
      this.streetHooks.checkObstacleHit(this.x, this.z)
    ) {
      this.speed *= 0.35;
      this.collisionCooldownSec = COLLISION_COOLDOWN_SEC;
      this.callbacks.onAction({ type: 'SCOOTER_COLLISION' });
    }

    const activeOrder = state.deliveryTickets.find(
      (order) => order.id === state.activeOrderId && order.status === 'en_route'
    );
    if (
      activeOrder &&
      Math.abs(this.z - activeOrder.dropoffDistanceM) <= DROPOFF_RADIUS_M
    ) {
      this.callbacks.onAction({
        type: 'COMPLETE_STREET_DELIVERY',
        orderId: activeOrder.id,
      });
    }

    const interactPressed = this.pendingInteract;
    const returnPressed = this.pendingReturn;
    this.pendingInteract = false;
    this.pendingReturn = false;

    if (
      state.activeOrderId === null &&
      (this.z <= RETURN_THRESHOLD_Z || interactPressed || returnPressed)
    ) {
      this.callbacks.onAction({ type: 'RETURN_TO_STORE' });
      return;
    }

    const posDelta = Math.hypot(this.x - state.player.x, this.z - state.player.z);
    const speedChanged = Math.abs(this.speed - state.player.speed) > 0.1;
    const yawChanged = Math.abs(this.yaw - state.player.yaw) > 0.01;

    if (posDelta > SYNC_POS_EPSILON || speedChanged || yawChanged) {
      this.callbacks.onAction({
        type: 'SYNC_PLAYER_TRANSFORM',
        transform: {
          x: this.x,
          z: this.z,
          yaw: this.yaw,
          speed: this.speed,
        },
      });
    }
  }
}
