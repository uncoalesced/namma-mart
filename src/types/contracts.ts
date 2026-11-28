// Engineered by uncoalesced

export const PALETTE_HEX = {
  midnight: '#091433',
  forest: '#394f3d',
  parchment: '#ebd6b4',
  terracotta: '#9c451b',
  oxblood: '#561118',
  surface: '#14203f',
  border: '#363b4d',
  muted: '#a79c8e',
} as const;

export const PALETTE_THREE = {
  midnight: 0x091433,
  forest: 0x394f3d,
  parchment: 0xebd6b4,
  terracotta: 0x9c451b,
  oxblood: 0x561118,
  surface: 0x14203f,
  border: 0x363b4d,
  muted: 0xa79c8e,
} as const;

export type ItemId =
  | 'nandini_milk'
  | 'maggi_masala'
  | 'filter_coffee'
  | 'lays_magic'
  | 'tender_coconut';

export interface ItemDefinition {
  id: ItemId;
  label: string;
  shortLabel: string;
  priceInr: number;
  shelfIndex: number;
  accentHex: string;
  accentThree: number;
}

export const ITEM_DEFINITIONS: Record<ItemId, ItemDefinition> = {
  nandini_milk: {
    id: 'nandini_milk',
    label: 'Nandini Blue Milk',
    shortLabel: 'Milk',
    priceInr: 28,
    shelfIndex: 0,
    accentHex: PALETTE_HEX.parchment,
    accentThree: PALETTE_THREE.parchment,
  },
  maggi_masala: {
    id: 'maggi_masala',
    label: 'Maggi Masala',
    shortLabel: 'Maggi',
    priceInr: 15,
    shelfIndex: 1,
    accentHex: PALETTE_HEX.terracotta,
    accentThree: PALETTE_THREE.terracotta,
  },
  filter_coffee: {
    id: 'filter_coffee',
    label: 'Filter Coffee Powder',
    shortLabel: 'Coffee',
    priceInr: 185,
    shelfIndex: 2,
    accentHex: PALETTE_HEX.oxblood,
    accentThree: PALETTE_THREE.oxblood,
  },
  lays_magic: {
    id: 'lays_magic',
    label: "Lay's Magic Masala",
    shortLabel: "Lay's",
    priceInr: 20,
    shelfIndex: 3,
    accentHex: PALETTE_HEX.midnight,
    accentThree: PALETTE_THREE.midnight,
  },
  tender_coconut: {
    id: 'tender_coconut',
    label: 'Tender Coconut',
    shortLabel: 'Coconut',
    priceInr: 50,
    shelfIndex: 4,
    accentHex: PALETTE_HEX.forest,
    accentThree: PALETTE_THREE.forest,
  },
};

export const ECLAIRS_VALUE_INR = 2;

export const SHIFT_CONFIG = {
  SHIFT_DURATION_SEC: 90,
  TARGET_REVENUE_INR: 6500,
  MIN_WIN_RATING: 3.5,
  EVENT_INTERVAL_SEC: 20,
  DELIVERY_PREP_SEC: 15,
  MAX_SHELF_STOCK: 5,
} as const;

export type StationId =
  | 'stock'
  | 'billing'
  | 'packing'
  | 'manager'
  | 'scooter_dock';

export type PlayerZone = 'store' | 'street';

export type ChaosEventType =
  | 'NONE'
  | 'UPI_DOWN'
  | 'RAIN_SURGE'
  | 'SILK_BOARD_RUSH';

export type QualityMode = 'gpu' | 'low-spec';

export type ShiftPhase = 'lobby' | 'playing' | 'ended';

export interface WalkInCustomer {
  id: string;
  name: string;
  items: ItemId[];
  scannedItems: ItemId[];
  needsToffeeChange: boolean;
  toffeeGiven: boolean;
  patienceSec: number;
  maxPatienceSec: number;
  dialogue: string;
}

export interface DeliveryOrder {
  id: string;
  platform: 'Zepto' | 'Blinkit' | 'Instamart';
  customerArea: string;
  items: ItemId[];
  packedItems: ItemId[];
  prepTimerSec: number;
  maxPrepTimerSec: number;
  dropoffDistanceM: number;
  payoutInr: number;
  status: 'packing' | 'ready_for_scooter' | 'en_route' | 'delivered' | 'expired';
}

export interface PlayerTransform {
  x: number;
  z: number;
  yaw: number;
  zone: PlayerZone;
  speed: number;
  carryingItem: ItemId | null;
  carryingOrderId: string | null;
  nearbyStation: StationId | null;
}

export interface FloatingFeedback {
  id: string;
  text: string;
  tone: 'positive' | 'warning' | 'alert';
  createdAtElapsedSec: number;
}

export interface ShiftStats {
  walkInsServed: number;
  deliveriesCompleted: number;
  ordersExpired: number;
  toffeeChangesGiven: number;
  eventsResolved: number;
  scooterCollisions: number;
}

export interface GameState {
  phase: ShiftPhase;
  qualityMode: QualityMode;
  timerSec: number;
  elapsedSec: number;
  revenueInr: number;
  rating: number;
  shelfStock: Record<ItemId, number>;
  walkInQueue: WalkInCustomer[];
  deliveryTickets: DeliveryOrder[];
  activeOrderId: string | null;
  activeEvent: ChaosEventType;
  eventTimeRemainingSec: number;
  upiFrozenSec: number;
  routerRebootProgress: number;
  carryBagDisputeActive: boolean;
  spillActive: boolean;
  coffeeBoostSec: number;
  player: PlayerTransform;
  feedbackQueue: FloatingFeedback[];
  stats: ShiftStats;
}

export type GameAction =
  | { type: 'START_SHIFT'; qualityMode?: QualityMode }
  | { type: 'RESET_SHIFT' }
  | { type: 'SET_QUALITY_MODE'; qualityMode: QualityMode }
  | { type: 'TICK'; dtSec: number }
  | { type: 'SYNC_PLAYER_TRANSFORM'; transform: Partial<PlayerTransform> }
  | { type: 'PICKUP_CRATE'; itemId: ItemId }
  | { type: 'RESTOCK_SHELF'; itemId: ItemId }
  | { type: 'SCAN_WALKIN_ITEM'; itemId: ItemId }
  | { type: 'COMPLETE_WALKIN_PAYMENT' }
  | { type: 'GIVE_TOFFEE_CHANGE' }
  | { type: 'PACK_ORDER_ITEM'; orderId: string; itemId: ItemId }
  | { type: 'MOUNT_SCOOTER'; orderId?: string }
  | { type: 'COMPLETE_STREET_DELIVERY'; orderId: string }
  | { type: 'RETURN_TO_STORE' }
  | { type: 'MASH_REBOOT_ROUTER' }
  | { type: 'SETTLE_CARRY_BAG' }
  | { type: 'SWEEP_SPILL' }
  | { type: 'TRIGGER_COFFEE_BOOST' }
  | { type: 'SCOOTER_HORN' }
  | { type: 'SCOOTER_COLLISION' };

export type SoundEffectId =
  | 'scan_beep'
  | 'upi_chime'
  | 'scooter_horn'
  | 'cash_register'
  | 'router_buzz'
  | 'order_expired'
  | 'coffee_boost';

export interface ISoundEngine {
  play(id: SoundEffectId): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  dispose(): void;
}

export interface SceneCallbacks {
  onAction: (action: GameAction) => void;
}

export interface INammaMartScene3D {
  mount(container: HTMLElement): void;
  update(state: GameState, dtSec: number): void;
  setQualityMode(mode: QualityMode): void;
  dispose(): void;
}

export interface TransportAdapter {
  readonly mode: 'singleplayer' | 'coop-relay';
  getState(): GameState;
  dispatch(action: GameAction): void;
  subscribe(listener: (state: GameState) => void): () => void;
  dispose(): void;
}
