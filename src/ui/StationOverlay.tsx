// Engineered by uncoalesced
import React, { useEffect, useState } from 'react';
import {
  Bike,
  Box,
  Check,
  Package,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Store,
  Volume2,
} from 'lucide-react';
import {
  ECLAIRS_VALUE_INR,
  GameAction,
  GameState,
  ITEM_DEFINITIONS,
  ItemId,
  SHIFT_CONFIG,
  StationId,
} from '../types/contracts';
import { ITEM_LIST } from '../core/items';
import {
  ITEM_SPRITES,
  PROP_SPRITES,
  TOFFEE_SPRITE,
} from '../assets/spriteManifest';

export interface StationOverlayProps {
  state: GameState;
  onAction: (action: GameAction) => void;
}

type ManualStationTab = Exclude<StationId, 'scooter_dock'>;

const STATION_TABS: readonly { id: ManualStationTab; keyNum: string; label: string }[] = [
  { id: 'stock', keyNum: '1', label: 'Stock' },
  { id: 'billing', keyNum: '2', label: 'Billing' },
  { id: 'packing', keyNum: '3', label: 'Packing' },
  { id: 'manager', keyNum: '4', label: 'Manager' },
];

function countItem(list: readonly ItemId[], id: ItemId): number {
  let count = 0;
  for (const item of list) {
    if (item === id) count += 1;
  }
  return count;
}

export const StationOverlay: React.FC<StationOverlayProps> = ({ state, onAction }) => {
  const [selectedTab, setSelectedTab] = useState<ManualStationTab | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (event.key === '1') setSelectedTab('stock');
      if (event.key === '2') setSelectedTab('billing');
      if (event.key === '3') setSelectedTab('packing');
      if (event.key === '4') setSelectedTab('manager');
      if (event.key === 'Escape') setSelectedTab(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (state.player.zone === 'street') {
    const activeOrder = state.deliveryTickets.find((o) => o.id === state.activeOrderId);
    return (
      <aside className="fixed right-4 bottom-4 z-20 w-full max-w-sm bg-midnight border border-border rounded-[10px] p-4 text-parchment space-y-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div className="flex items-center gap-2">
            <img
              src={PROP_SPRITES.bag}
              alt="Delivery Bag"
              width={24}
              height={24}
              className="w-6 h-6 rounded-[4px] border border-border bg-surface object-contain p-0.5 shrink-0"
            />
            <Bike className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
            <span className="nm-heading text-sm">STREET DELIVERY</span>
          </div>
          <span className="nm-numeral text-xs px-2 py-0.5 rounded-[4px] bg-surface border border-border">
            Z: {Math.round(state.player.z)}m
          </span>
        </div>

        {activeOrder ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-muted">{activeOrder.platform.toUpperCase()}</span>
              <span className="nm-numeral text-parchment">
                PAYOUT INR {activeOrder.payoutInr}
              </span>
            </div>
            <p className="text-sm text-parchment font-medium">{activeOrder.customerArea}</p>
            {(() => {
              const distancePct = Math.min(
                100,
                Math.max(
                  0,
                  Math.round((state.player.z / activeOrder.dropoffDistanceM) * 100)
                )
              );
              const atDropoff = state.player.z >= activeOrder.dropoffDistanceM - 8;
              return (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-muted">
                        {atDropoff ? 'AT DROPOFF ZONE' : 'EN ROUTE'}
                      </span>
                      <span className="nm-numeral text-parchment">
                        {Math.max(0, Math.round(state.player.z))}m /{' '}
                        {activeOrder.dropoffDistanceM}m
                      </span>
                    </div>
                    <div className="h-2 w-full bg-surface border border-border rounded-[4px] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          atDropoff ? 'bg-forest' : 'bg-terracotta'
                        }`}
                        style={{ width: `${distancePct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onAction({
                          type: 'COMPLETE_STREET_DELIVERY',
                          orderId: activeOrder.id,
                        })
                      }
                      className={`flex-1 px-3 py-2 rounded-[4px] border border-parchment text-parchment font-mono text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5 ${
                        atDropoff ? 'bg-forest' : 'bg-terracotta'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                      {atDropoff ? 'Drop Off Now' : 'Complete Dropoff'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAction({ type: 'SCOOTER_HORN' })}
                      className="px-3 py-2 rounded-[4px] bg-surface border border-border text-parchment font-mono text-xs uppercase cursor-pointer flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Horn
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-muted">
              Delivery dropped off! Dock your scooter back at Namma Mart.
            </p>
            <button
              type="button"
              onClick={() => onAction({ type: 'RETURN_TO_STORE' })}
              className="w-full px-3 py-2 rounded-[4px] bg-terracotta border border-parchment text-parchment font-mono text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5" strokeWidth={1.75} />
              Return to Store
            </button>
          </div>
        )}
      </aside>
    );
  }

  const activeStation: StationId | null = state.player.nearbyStation ?? selectedTab;
  const frontCustomer = state.walkInQueue[0] ?? null;
  const openOrders = state.deliveryTickets.filter(
    (o) => o.status === 'packing' || o.status === 'ready_for_scooter'
  );
  const readyOrder = state.deliveryTickets.find((o) => o.status === 'ready_for_scooter');
  const hasManagerAlert =
    state.upiFrozenSec > 0 || state.carryBagDisputeActive || state.spillActive;

  return (
    <aside className="fixed right-4 bottom-4 z-20 w-[calc(100%-2rem)] max-w-md space-y-2">
      <div
        className="flex items-center justify-end gap-1.5"
        role="tablist"
        aria-label="Store Stations"
      >
        {STATION_TABS.map((tab) => {
          const isSelected = activeStation === tab.id;
          const alertDot = tab.id === 'manager' && hasManagerAlert;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() =>
                setSelectedTab((prev) => (prev === tab.id ? null : tab.id))
              }
              className={`px-2.5 py-1.5 rounded-[4px] border font-mono text-xs uppercase tracking-wider transition-colors duration-150 cursor-pointer flex items-center gap-1.5 ${
                alertDot
                  ? 'bg-oxblood border-parchment text-parchment'
                  : isSelected
                  ? 'bg-terracotta border-parchment text-parchment'
                  : 'bg-midnight border-border text-muted hover:text-parchment'
              }`}
            >
              <span className="nm-numeral">{tab.keyNum}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeStation !== null && (
        <section className="bg-midnight border border-border rounded-[10px] p-4 text-parchment space-y-3">
          {activeStation === 'stock' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <img
                    src={PROP_SPRITES.crate}
                    alt="Stock Crate"
                    width={24}
                    height={24}
                    className="w-6 h-6 rounded-[4px] border border-border bg-surface object-contain p-0.5 shrink-0"
                  />
                  <Package className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
                  <h3 className="nm-heading text-sm">SHELF STOCK & CRATES</h3>
                </div>
                <span className="nm-numeral text-xs text-muted">MAX {SHIFT_CONFIG.MAX_SHELF_STOCK}</span>
              </div>
              <div className="divide-y divide-border border border-border rounded-[10px] overflow-hidden">
                {ITEM_LIST.map((item) => {
                  const stock = state.shelfStock[item.id];
                  const isLow = stock <= 1;
                  return (
                    <div
                      key={item.id}
                      className="px-3 py-2 bg-surface flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={ITEM_SPRITES[item.id]}
                          alt={item.label}
                          width={28}
                          height={28}
                          className="w-7 h-7 rounded-[4px] border border-border bg-midnight object-contain p-0.5 shrink-0"
                        />
                        <div>
                          <p className="text-xs font-medium text-parchment">{item.label}</p>
                          <p
                            className={`nm-numeral text-xs ${
                              isLow ? 'text-terracotta' : 'text-muted'
                            }`}
                          >
                            Stock: {stock} / {SHIFT_CONFIG.MAX_SHELF_STOCK} | INR {item.priceInr}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAction({ type: 'PICKUP_CRATE', itemId: item.id })}
                          className="px-2 py-1 rounded-[4px] border border-border bg-midnight text-parchment font-mono text-xs cursor-pointer hover:border-parchment"
                        >
                          Crate
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction({ type: 'RESTOCK_SHELF', itemId: item.id })}
                          disabled={stock >= SHIFT_CONFIG.MAX_SHELF_STOCK}
                          className={`px-2 py-1 rounded-[4px] border font-mono text-xs ${
                            stock >= SHIFT_CONFIG.MAX_SHELF_STOCK
                              ? 'bg-midnight border-border text-muted cursor-not-allowed'
                              : 'bg-forest border-parchment text-parchment cursor-pointer'
                          }`}
                        >
                          Restock
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeStation === 'billing' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <img
                    src={PROP_SPRITES.upi_stand}
                    alt="UPI Stand"
                    width={24}
                    height={24}
                    className="w-6 h-6 rounded-[4px] border border-border bg-surface object-contain p-0.5 shrink-0"
                  />
                  <Receipt className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
                  <h3 className="nm-heading text-sm">BILLING COUNTER</h3>
                </div>
                <span className="nm-numeral text-xs text-muted">
                  QUEUE: {state.walkInQueue.length}
                </span>
              </div>

              {state.upiFrozenSec > 0 && (
                <div className="px-3 py-2 rounded-[4px] bg-oxblood border border-parchment text-parchment text-xs font-mono flex items-center justify-between">
                  <span>UPI QR FROZEN ({Math.ceil(state.upiFrozenSec)}s)</span>
                  <button
                    type="button"
                    onClick={() => onAction({ type: 'MASH_REBOOT_ROUTER' })}
                    className="px-2 py-0.5 rounded-[4px] bg-midnight border border-parchment text-parchment cursor-pointer"
                  >
                    REBOOT ({state.routerRebootProgress}%)
                  </button>
                </div>
              )}

              {frontCustomer ? (
                <div className="space-y-2.5">
                  <div className="bg-parchment text-midnight rounded-[10px] p-3 border border-border space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="nm-heading text-xs">{frontCustomer.name}</span>
                      <span className="nm-numeral text-xs">
                        Patience: {Math.ceil(frontCustomer.patienceSec)}s
                      </span>
                    </div>
                    <p className="text-xs italic">&ldquo;{frontCustomer.dialogue}&rdquo;</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {frontCustomer.items.map((itemId, idx) => {
                      const def = ITEM_DEFINITIONS[itemId];
                      const scannedCount = countItem(frontCustomer.scannedItems, itemId);
                      const seenUpToHere = countItem(
                        frontCustomer.items.slice(0, idx + 1),
                        itemId
                      );
                      const isScanned = scannedCount >= seenUpToHere;
                      return (
                        <button
                          key={`${itemId}-${idx}`}
                          type="button"
                          disabled={isScanned}
                          onClick={() =>
                            onAction({ type: 'SCAN_WALKIN_ITEM', itemId })
                          }
                          className={`px-2.5 py-1.5 rounded-[4px] border font-mono text-xs flex items-center gap-1 ${
                            isScanned
                              ? 'bg-forest border-parchment text-parchment cursor-default'
                              : 'bg-surface border-border text-parchment hover:border-parchment cursor-pointer'
                          }`}
                        >
                          {isScanned && <Check className="w-3 h-3" strokeWidth={1.75} />}
                          <span>Scan {def.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {frontCustomer.needsToffeeChange && (
                      <button
                        type="button"
                        disabled={frontCustomer.toffeeGiven}
                        onClick={() => onAction({ type: 'GIVE_TOFFEE_CHANGE' })}
                        className={`px-3 py-2 rounded-[4px] border font-mono text-xs uppercase flex items-center gap-1.5 ${
                          frontCustomer.toffeeGiven
                            ? 'bg-forest border-parchment text-parchment cursor-default'
                            : 'bg-terracotta border-parchment text-parchment cursor-pointer'
                        }`}
                      >
                        <img
                          src={TOFFEE_SPRITE}
                          alt="Eclairs"
                          width={18}
                          height={18}
                          className="w-4.5 h-4.5 rounded-[4px] bg-midnight object-contain shrink-0"
                        />
                        {frontCustomer.toffeeGiven
                          ? 'Eclairs Given'
                          : `Give Eclairs (INR ${ECLAIRS_VALUE_INR})`}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onAction({ type: 'COMPLETE_WALKIN_PAYMENT' })}
                      className="flex-1 px-3 py-2 rounded-[4px] bg-terracotta border border-parchment text-parchment font-mono text-xs uppercase tracking-wider cursor-pointer hover:bg-oxblood"
                    >
                      Complete Bill
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted">No walk-in customers at billing right now.</p>
              )}
            </div>
          )}

          {activeStation === 'packing' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <img
                    src={PROP_SPRITES.bag}
                    alt="Packing Bag"
                    width={24}
                    height={24}
                    className="w-6 h-6 rounded-[4px] border border-border bg-surface object-contain p-0.5 shrink-0"
                  />
                  <Box className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
                  <h3 className="nm-heading text-sm">DELIVERY PACKING TABLE</h3>
                </div>
                <span className="nm-numeral text-xs text-muted">
                  OPEN: {openOrders.length}
                </span>
              </div>

              {openOrders.length === 0 ? (
                <p className="text-xs text-muted">No active delivery tickets right now.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {openOrders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-border rounded-[10px] bg-surface p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-parchment font-semibold">
                          {order.platform} | {order.id}
                        </span>
                        <span
                          className={`nm-numeral px-1.5 py-0.5 rounded-[4px] border ${
                            order.status === 'ready_for_scooter'
                              ? 'bg-forest border-parchment text-parchment'
                              : order.prepTimerSec <= 5
                              ? 'bg-oxblood border-parchment text-parchment'
                              : 'bg-midnight border-border text-parchment'
                          }`}
                        >
                          {order.status === 'ready_for_scooter'
                            ? 'READY'
                            : `${Math.ceil(order.prepTimerSec)}s`}
                        </span>
                      </div>

                      <p className="text-xs text-muted">
                        {order.customerArea} ({order.dropoffDistanceM}m) | INR {order.payoutInr}
                      </p>

                      {order.status === 'packing' ? (
                        <div className="flex flex-wrap gap-1.5">
                          {order.items.map((itemId, idx) => {
                            const def = ITEM_DEFINITIONS[itemId];
                            const packedCount = countItem(order.packedItems, itemId);
                            const seenUpToHere = countItem(
                              order.items.slice(0, idx + 1),
                              itemId
                            );
                            const isPacked = packedCount >= seenUpToHere;
                            return (
                              <button
                                key={`${order.id}-${itemId}-${idx}`}
                                type="button"
                                disabled={isPacked}
                                onClick={() =>
                                  onAction({
                                    type: 'PACK_ORDER_ITEM',
                                    orderId: order.id,
                                    itemId,
                                  })
                                }
                                className={`px-2 py-1 rounded-[4px] border font-mono text-xs ${
                                  isPacked
                                    ? 'bg-forest border-parchment text-parchment cursor-default'
                                    : 'bg-midnight border-border text-parchment hover:border-parchment cursor-pointer'
                                }`}
                              >
                                {isPacked ? `Packed ${def.shortLabel}` : `Pack ${def.shortLabel}`}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onAction({ type: 'MOUNT_SCOOTER', orderId: order.id })
                          }
                          className="w-full px-3 py-2 rounded-[4px] bg-terracotta border border-parchment text-parchment font-mono text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Bike className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Mount Scooter & Deliver
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeStation === 'manager' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
                  <h3 className="nm-heading text-sm">MANAGER DESK & CHAOS</h3>
                </div>
                <span className="nm-numeral text-xs text-muted">
                  RESOLVED: {state.stats.eventsResolved}
                </span>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  disabled={state.upiFrozenSec <= 0 && state.activeEvent !== 'UPI_DOWN'}
                  onClick={() => onAction({ type: 'MASH_REBOOT_ROUTER' })}
                  className={`w-full px-3 py-2 rounded-[4px] border font-mono text-xs uppercase tracking-wider flex items-center justify-between ${
                    state.upiFrozenSec > 0 || state.activeEvent === 'UPI_DOWN'
                      ? 'bg-oxblood border-parchment text-parchment cursor-pointer'
                      : 'bg-surface border-border text-muted cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <img
                      src={PROP_SPRITES.router}
                      alt="UPI Router"
                      width={20}
                      height={20}
                      className="w-5 h-5 rounded-[4px] bg-midnight object-contain shrink-0"
                    />
                    <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    [REBOOT ROUTER]
                  </span>
                  <span className="nm-numeral">{state.routerRebootProgress}%</span>
                </button>

                <button
                  type="button"
                  disabled={!state.carryBagDisputeActive}
                  onClick={() => onAction({ type: 'SETTLE_CARRY_BAG' })}
                  className={`w-full px-3 py-2 rounded-[4px] border font-mono text-xs uppercase tracking-wider flex items-center justify-between ${
                    state.carryBagDisputeActive
                      ? 'bg-terracotta border-parchment text-parchment cursor-pointer'
                      : 'bg-surface border-border text-muted cursor-not-allowed'
                  }`}
                >
                  <span>[SETTLE INR 5 BAG]</span>
                  <span>{state.carryBagDisputeActive ? 'DISPUTE ACTIVE' : 'CLEAR'}</span>
                </button>

                <button
                  type="button"
                  disabled={!state.spillActive}
                  onClick={() => onAction({ type: 'SWEEP_SPILL' })}
                  className={`w-full px-3 py-2 rounded-[4px] border font-mono text-xs uppercase tracking-wider flex items-center justify-between ${
                    state.spillActive
                      ? 'bg-terracotta border-parchment text-parchment cursor-pointer'
                      : 'bg-surface border-border text-muted cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                    [SWEEP SPILL]
                  </span>
                  <span>{state.spillActive ? 'WET FLOOR' : 'DRY'}</span>
                </button>
              </div>
            </div>
          )}

          {activeStation === 'scooter_dock' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <Bike className="w-4 h-4 text-terracotta" strokeWidth={1.75} />
                  <h3 className="nm-heading text-sm">SCOOTER DOCK</h3>
                </div>
              </div>
              {readyOrder ? (
                <button
                  type="button"
                  onClick={() =>
                    onAction({ type: 'MOUNT_SCOOTER', orderId: readyOrder.id })
                  }
                  className="w-full px-3 py-2.5 rounded-[4px] bg-terracotta border border-parchment text-parchment font-mono text-xs uppercase tracking-wider cursor-pointer flex items-center justify-center gap-2"
                >
                  <Bike className="w-4 h-4" strokeWidth={1.75} />
                  Deliver {readyOrder.platform} {readyOrder.id} ({readyOrder.dropoffDistanceM}m)
                </button>
              ) : (
                <p className="text-xs text-muted">
                  Pack a delivery ticket at the Packing Table first before riding out.
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </aside>
  );
};
