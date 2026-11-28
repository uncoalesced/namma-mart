// Engineered by uncoalesced
import { ItemId } from '../types/contracts';

export const ITEM_SPRITES: Record<ItemId, string> = {
  nandini_milk: '/assets/sprites/item_milk.png',
  maggi_masala: '/assets/sprites/item_maggi.png',
  filter_coffee: '/assets/sprites/item_coffee.png',
  lays_magic: '/assets/sprites/item_chips.png',
  tender_coconut: '/assets/sprites/item_coconut.png',
};

export const TOFFEE_SPRITE = '/assets/sprites/item_toffee.png';

export const ROLE_SPRITES: Record<'stock' | 'billing' | 'delivery' | 'chaos', string> = {
  stock: '/assets/sprites/role_stock.png',
  billing: '/assets/sprites/role_billing.png',
  delivery: '/assets/sprites/role_delivery.png',
  chaos: '/assets/sprites/role_manager.png',
};

export const PROP_SPRITES: Record<'crate' | 'upi_stand' | 'bag' | 'router', string> = {
  crate: '/assets/sprites/prop_crate.png',
  upi_stand: '/assets/sprites/prop_upi_stand.png',
  bag: '/assets/sprites/prop_bag.png',
  router: '/assets/sprites/prop_router.png',
};

export const ALL_SPRITE_FILES: readonly string[] = [
  'item_milk.png',
  'item_maggi.png',
  'item_coffee.png',
  'item_chips.png',
  'item_coconut.png',
  'item_toffee.png',
  'role_stock.png',
  'role_billing.png',
  'role_delivery.png',
  'role_manager.png',
  'prop_crate.png',
  'prop_upi_stand.png',
  'prop_bag.png',
  'prop_router.png',
];
