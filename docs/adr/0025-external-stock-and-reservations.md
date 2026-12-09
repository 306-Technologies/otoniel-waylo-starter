# 0025: External stock on native inventory levels, reservations only for our own orders

Status: proposed
Date: 2026-11-30

## Context
- A merchant's stock usually lives in another system (an ERP or a warehouse system). That system knows the quantity it can sell; Waylo Commerce has to stop two buyers from taking the last unit between its updates.
- Medusa 2.22 already keeps an inventory level per item and stock location (`stocked_quantity`, `reserved_quantity`) and reserves stock inside `completeCartWorkflow`, under a lock on the inventory items, after checking availability. A checkout that fails after reserving is compensated, and the reservation is deleted. Cancelling an order deletes its reservations.
- `POST /admin/inventory-items/location-levels/batch` (`batchInventoryItemLevelsWorkflow`) creates and updates levels in one call, and accepts a secret admin API key.

## Decision
- **Stock in.** The external system writes its sellable quantity to `stocked_quantity` through the native batch route with a secret API key. Nothing is computed at request time. A write never touches `reserved_quantity`.
- **Reservations.** Only Waylo Commerce's own orders reserve, through the native checkout. Carts, quotes and approval requests hold nothing (see Inventory and reservations in `docs/architecture.md`). Available to sell is `stocked_quantity − reserved_quantity` at the cart's sales channel locations.
- **No custom model.** No hold table, no time-limited cart reservation and no job to expire one. A checkout either places the order and reserves, or fails and holds nothing.
- `store-inventory-reservations.spec.ts` covers it: parallel checkouts for the last unit place one order and one reservation; a failed checkout holds nothing and completes once stock is written; a stock write leaves reservations alone; cancelling releases the reservation.

Rejected:
- Holding stock when checkout starts, with a time limit: a buyer who leaves blocks stock until it expires, and the native lock already settles races at the moment of the order.
- A Waylo-side copy of the external quantity: two numbers for one fact, and the native availability checks wouldn't read it.

## Consequences
- Once the external system counts an order Waylo Commerce sent it, its next write already excludes those units while the order's reservation still subtracts them, so they count twice until the order is fulfilled. Either the external system sends on-hand stock that ignores Waylo's open orders, or the reservation is released when the external system confirms the order. Which one depends on the integration *(verify, per integration)*.
- Fulfilling in Medusa decrements `stocked_quantity`. When the external system ships the order and writes its own quantity, the next write overwrites that decrement, which is what we want.
- A per-source-system mapping (`source_reference`) and per-item results for stock writes come with the `data-sync` plugin; until then a connected system addresses inventory items by ID.
- A secret admin API key can do anything an admin can. Before a merchant connects a stock system, the key's user needs a role limited to the `inventory` access area, so a leaked key can only write stock levels *(verify, access-control roles for API keys)*.
