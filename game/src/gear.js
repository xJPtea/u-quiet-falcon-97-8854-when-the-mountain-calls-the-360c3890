// Gear: what the pass hands out, what it opens, and the two progression systems
// (found gear plus shrine blessings; XP levels live in combat.js). A tile the gear
// gates is impassable until the gear is carried, so every route is a decision.
export const GEAR = {
  rope: { name: 'Rope', glyph: 'R', desc: 'Cross chasms (C).' },
  axe: { name: 'Ice Axe', glyph: 'X', desc: 'Climb ice walls (I).' },
  torch: { name: 'Torch', glyph: 'T', desc: 'Light (T) or scare wolves. Burns 40 turns.' },
  lantern: { name: 'Lantern', glyph: 'L', desc: 'See far in the dark cave.' },
  potion: { name: 'Potion', glyph: '+', desc: 'Drink (Q): heal 10 HP.' },
  ration: { name: 'Ration', glyph: 'o', desc: 'Eat (E): heal 4 HP.' },
};

export const BLESSINGS = [
  { id: 'vigor', name: 'Vigor', desc: '+8 max HP, heal 8' },
  { id: 'edge', name: 'Sharp Edge', desc: '+2 fight damage' },
  { id: 'sight', name: 'Far Sight', desc: '+light radius, see traps' },
];

/** Can the carrier step on this tile? Gear gates danger; everything else is open. */
export function canCross(tile, gear) {
  if (tile === 'C') return gear.rope > 0;
  if (tile === 'I') return gear.axe > 0;
  return true;
}

/** Why a tile is shut, in words the HUD can show. */
export function gateReason(tile) {
  if (tile === 'C') return 'The chasm needs a ROPE.';
  if (tile === 'I') return 'The ice wall needs an ICE AXE.';
  return '';
}

/** The light radius around @ right now: dark cave, torch, lantern, blessing. */
export function lightRadius(gear, torchLit, blessings, inDark) {
  if (!inDark) return 99;
  let radius = 3;
  if (gear.lantern > 0) radius = 7;
  if (torchLit) radius = Math.max(radius, 6);
  if (blessings.includes('sight')) radius += 2;
  return radius;
}

export function emptyGear() {
  return { rope: 0, axe: 0, torch: 0, lantern: 0, potion: 1, ration: 1 };
}

/** One line of gear for the HUD, only what is carried. */
export function gearLine(gear) {
  const parts = [];
  if (gear.rope > 0) parts.push('Rope');
  if (gear.axe > 0) parts.push('Ice Axe');
  if (gear.torch > 0) parts.push(`Torch x${gear.torch}`);
  if (gear.lantern > 0) parts.push('Lantern');
  if (gear.potion > 0) parts.push(`Potion x${gear.potion}`);
  if (gear.ration > 0) parts.push(`Ration x${gear.ration}`);
  return parts.length > 0 ? parts.join('  ') : 'empty hands';
}
