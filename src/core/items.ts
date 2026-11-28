// Engineered by uncoalesced
import {
  ITEM_DEFINITIONS,
  ItemDefinition,
  ItemId,
  SHIFT_CONFIG,
} from '../types/contracts';

export const ITEM_IDS: readonly ItemId[] = [
  'nandini_milk',
  'maggi_masala',
  'filter_coffee',
  'lays_magic',
  'tender_coconut',
] as const;

export const ITEM_LIST: readonly ItemDefinition[] = ITEM_IDS.map(
  (id) => ITEM_DEFINITIONS[id]
).sort((a, b) => a.shelfIndex - b.shelfIndex);

export function createInitialShelfStock(): Record<ItemId, number> {
  return {
    nandini_milk: SHIFT_CONFIG.MAX_SHELF_STOCK,
    maggi_masala: SHIFT_CONFIG.MAX_SHELF_STOCK,
    filter_coffee: SHIFT_CONFIG.MAX_SHELF_STOCK,
    lays_magic: SHIFT_CONFIG.MAX_SHELF_STOCK,
    tender_coconut: SHIFT_CONFIG.MAX_SHELF_STOCK,
  };
}

export function getItemDefinition(itemId: ItemId): ItemDefinition {
  return ITEM_DEFINITIONS[itemId];
}

export function calculateItemsTotalInr(items: readonly ItemId[]): number {
  return items.reduce((sum, itemId) => sum + ITEM_DEFINITIONS[itemId].priceInr, 0);
}

export function isShelfEmpty(
  shelfStock: Readonly<Record<ItemId, number>>,
  itemId: ItemId
): boolean {
  return shelfStock[itemId] <= 0;
}

export function isShelfFull(
  shelfStock: Readonly<Record<ItemId, number>>,
  itemId: ItemId
): boolean {
  return shelfStock[itemId] >= SHIFT_CONFIG.MAX_SHELF_STOCK;
}

export function getLowStockItems(
  shelfStock: Readonly<Record<ItemId, number>>,
  threshold = 1
): ItemId[] {
  return ITEM_IDS.filter((itemId) => shelfStock[itemId] <= threshold);
}

export function consumeShelfItem(
  shelfStock: Readonly<Record<ItemId, number>>,
  itemId: ItemId
): Record<ItemId, number> {
  const nextCount = Math.max(0, shelfStock[itemId] - 1);
  return {
    ...shelfStock,
    [itemId]: nextCount,
  };
}

export function restockShelfItem(
  shelfStock: Readonly<Record<ItemId, number>>,
  itemId: ItemId,
  amount: number = SHIFT_CONFIG.MAX_SHELF_STOCK
): Record<ItemId, number> {
  const nextCount = Math.min(SHIFT_CONFIG.MAX_SHELF_STOCK, shelfStock[itemId] + amount);
  return {
    ...shelfStock,
    [itemId]: nextCount,
  };
}
