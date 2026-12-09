import assert from 'node:assert/strict';
import {
  applyFixedSlotOrder,
  placementIsLive,
  restoreSponsoredPositions,
  slotIdsFromPlacements,
  stampSponsored,
  validateBannerDrafts,
  validatePlacementDrafts,
} from './categoryFixedSlots.ts';

const rows = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));

assert.deepEqual(
  applyFixedSlotOrder(rows, []).map((row) => row.id),
  ['a', 'b', 'c', 'd', 'e'],
  'no sponsored positions keeps the current order',
);

assert.deepEqual(
  applyFixedSlotOrder(rows, [null, 'e', null]).map((row) => row.id),
  ['a', 'e', 'b', 'c', 'd'],
  'only position 2 is pinned',
);

assert.deepEqual(
  applyFixedSlotOrder(rows, ['c', null, 'a']).map((row) => row.id),
  ['c', 'b', 'a', 'd', 'e'],
  'positions 1 and 3 stay put while the rest follow',
);

assert.deepEqual(
  applyFixedSlotOrder(rows, ['a', 'b', 'c']).map((row) => row.id),
  ['a', 'b', 'c', 'd', 'e'],
  'all three positions can be occupied',
);

assert.deepEqual(
  applyFixedSlotOrder(rows, ['b', 'b', null]).map((row) => row.id),
  ['b', 'b', 'a', 'c', 'd', 'e'],
  'an explicit duplicate can occupy two positions',
);

assert.deepEqual(
  slotIdsFromPlacements([
    { position: 1, business_id: 'b', active: true },
    { position: 2, business_id: 'b', active: true },
  ]),
  ['b', null, null],
  'the same business is not copied into a second position unless allowed',
);

assert.deepEqual(
  slotIdsFromPlacements([
    { position: 1, business_id: 'b', active: true, allow_duplicate: true },
    { position: 3, business_id: 'b', active: true, allow_duplicate: true },
    { position: 2, business_id: 'c', active: false },
  ]),
  ['b', null, 'b'],
  'inactive placements leave the slot empty',
);

assert.equal(
  placementIsLive({
    business_id: 'b',
    active: true,
    expires_at: new Date(Date.now() - 1000).toISOString(),
  }),
  false,
);

const stamped = stampSponsored(applyFixedSlotOrder(rows, [null, 'e', null]), [null, 'e', null]);
assert.equal(stamped[1].sponsored, true);
assert.equal(stamped[0].sponsored, false);
const shuffled = restoreSponsoredPositions([...stamped].reverse());
assert.equal(shuffled[1].id, 'e');

assert.match(
  validatePlacementDrafts([
    { position: 1, businessId: 'b', active: true },
    { position: 2, businessId: 'b', active: true },
  ]) || '',
  /another position/,
);

assert.equal(
  validatePlacementDrafts([
    { position: 1, businessId: 'b', active: true, allowDuplicate: true },
    { position: 2, businessId: 'b', active: true, allowDuplicate: true },
  ]),
  null,
);

assert.match(
  validateBannerDrafts([
    { imageUrl: 'a', businessId: '1', active: true },
    { imageUrl: 'b', businessId: '2', active: true },
    { imageUrl: 'c', businessId: '3', active: true },
    { imageUrl: 'd', businessId: '4', active: true },
  ]) || '',
  /Only 3 banners/,
);

assert.equal(
  validateBannerDrafts([
    { imageUrl: 'a', businessId: '1', active: true },
    { imageUrl: 'b', businessId: '2', active: false },
    { imageUrl: 'c', businessId: '3', active: true },
    { imageUrl: 'd', businessId: '4', active: true },
  ]),
  null,
);

assert.match(validateBannerDrafts([{ imageUrl: 'a', businessId: '', active: true }]) || '', /business profile/);

console.log('category sponsorship tests passed');
