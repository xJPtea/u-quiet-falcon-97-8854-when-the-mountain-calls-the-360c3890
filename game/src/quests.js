// The seed's one quest: which kind, where its target waits, and the true clue that
// points at it. Every seed sets exactly one of the three, and the clue always names
// the true region and landmark, never a decoy.
export const REGION_NAMES = [
  'Trailhead',
  'Birch Hollow',
  'Wolf Den',
  'Scree Slope',
  'Frozen Tarn',
  'Old Shrine',
  'The Chasm',
  'Pinewood',
  'Summit Gate',
];

export const QUEST_TYPES = {
  relic: {
    id: 'relic',
    verb: 'RECOVER THE RELIC',
    targetChar: '%',
    targetName: 'the Sun Relic',
    intro: 'A relic of the old mountain folk lies somewhere in the pass. Bring it home.',
    guardianName: 'Stone Warden',
  },
  curse: {
    id: 'curse',
    verb: 'BREAK THE CURSE',
    targetChar: 'A',
    targetName: 'the Cursed Altar',
    intro: 'A curse hangs over the pass. Break it at its altar, then walk home alive.',
    guardianName: 'Curse Keeper',
  },
  beast: {
    id: 'beast',
    verb: 'DRIVE OUT THE BEAST',
    targetChar: 'G',
    targetName: 'the Grey Beast',
    intro: 'A beast has claimed the high pass. Drive it out, then walk home alive.',
    guardianName: 'The Grey Beast',
  },
};

const LANDMARKS = {
  relic: ['beneath the white birch', 'under the fallen standing stone', 'in the cairn of pale rocks'],
  curse: ['where the black candles burn', 'beside the cracked bell', 'under the weeping pine'],
  beast: ['in the den of old bones', 'where the snow never melts', 'past the broken watch-post'],
};

/** Pick the seed's quest: kind, target region (always one of the far three), landmark, clue. */
export function pickQuest(rng) {
  const kinds = Object.keys(QUEST_TYPES);
  const kind = kinds[rng.int(kinds.length)];
  const type = QUEST_TYPES[kind];
  const farRegions = [6, 7, 8]; // 0-based: The Chasm, Pinewood, Summit Gate
  const targetRegion = farRegions[rng.int(farRegions.length)];
  const landmark = rng.pick(LANDMARKS[kind]);
  const regionName = REGION_NAMES[targetRegion];
  return {
    kind,
    verb: type.verb,
    targetChar: type.targetChar,
    targetName: type.targetName,
    guardianName: type.guardianName,
    intro: type.intro,
    targetRegion,
    regionName,
    landmark,
    clue: `TRUE CLUE: ${type.targetName} waits ${landmark} in region ${targetRegion + 1}, ${regionName}.`,
    done: false,
  };
}

/** The short quest line the HUD shows every turn. */
export function questLine(quest) {
  return `${quest.verb} — ${quest.targetName}`;
}
