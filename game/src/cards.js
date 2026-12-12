// cards.js — the Lanternfall card pool, relics and potions.
// A card is data: combat.js interprets its effect spec, render-cards.js draws it.
// `up` is the upgraded (+) version of the same card, earned at a rest site.

export const RARITY_COLORS = {
  starter: '#9db8bd', common: '#d8e6e2', uncommon: '#57c7d4', rare: '#f0c674',
};
export const TYPE_COLORS = {
  attack: '#c94f3d', skill: '#2e7f8f', power: '#7b4fa6',
};

const C = (id, name, cost, type, rarity, art, spec, up = {}, flavor = '') =>
  ({ id, name, cost, type, rarity, art, spec, up, flavor });

export const CARDS = [
  // --- starter deck ---
  C('wick-strike', 'Wick Strike', 1, 'attack', 'starter', 'slash', { dmg: 7 }, { dmg: 10 }, 'A lantern swung like a mace.'),
  C('tide-guard', 'Tide Guard', 1, 'skill', 'starter', 'shield', { block: 6 }, { block: 9 }, 'Hold the line against the water.'),
  C('spark', 'Spark', 0, 'attack', 'starter', 'spark', { dmg: 3, ember: 2 }, { dmg: 4, ember: 3 }, 'It only needs to catch.'),
  C('kindle', 'Kindle', 1, 'skill', 'starter', 'flame', { ember: 4 }, { ember: 6 }, 'Feed the small fire.'),
  // --- common attacks ---
  C('ember-lash', 'Ember Lash', 1, 'attack', 'common', 'lash', { dmg: 4, hits: 2 }, { dmg: 5 }, 'Twice, and both times burning.'),
  C('bell-toll', 'Bell Toll', 2, 'attack', 'common', 'bell', { dmg: 11, weak: 1 }, { dmg: 14 }, 'The drowned bell answers.'),
  C('harpoon', 'Harpoon Throw', 1, 'attack', 'common', 'harpoon', { dmg: 7, vuln: 1 }, { dmg: 9, vuln: 2 }, 'Mark it for the crew.'),
  C('undertow', 'Undertow', 1, 'attack', 'common', 'wave', { dmg: 5, draw: 1 }, { dmg: 7 }, 'The current gives back.'),
  C('glass-shiv', 'Glass Shiv', 0, 'attack', 'common', 'shiv', { dmg: 4, exhaust: true }, { dmg: 6 }, 'One use. Make it count.'),
  C('sweeping-arc', 'Sweeping Arc', 2, 'attack', 'common', 'arc', { dmg: 8, aoe: true }, { dmg: 11 }, 'Room for everyone.'),
  // --- common skills ---
  C('salt-ward', 'Salt Ward', 1, 'skill', 'common', 'ward', { block: 7 }, { block: 10 }, 'Salt remembers dry land.'),
  C('oil-slick', 'Oil Slick', 1, 'skill', 'common', 'oil', { weak: 2, ember: 2 }, { weak: 3 }, 'Slippery, then flammable.'),
  C('second-wind', 'Second Wind', 1, 'skill', 'common', 'wind', { draw: 2 }, { draw: 3 }, 'Breathe. The tide waits.'),
  C('brace', 'Brace for Impact', 2, 'skill', 'common', 'brace', { block: 12 }, { block: 16 }, 'Feet planted. Lantern high.'),
  C('flash-powder', 'Flash Powder', 0, 'skill', 'common', 'flash', { vuln: 1, exhaust: true }, { vuln: 2 }, 'Now. While it blinks.'),
  C('mend-net', 'Mend the Net', 1, 'skill', 'common', 'net', { block: 4, heal: 3 }, { block: 6, heal: 5 }, 'Small repairs, done daily.'),
  // --- uncommon ---
  C('aegis-slam', 'Aegis Slam', 1, 'attack', 'uncommon', 'aegis', { dmgFromBlock: true }, { cost: 0 }, 'Your wall becomes your weapon.'),
  C('stoke-the-fire', 'Stoke the Fire', 1, 'skill', 'uncommon', 'stoke', { doubleEmber: true }, { cost: 0 }, 'Twice as bright, twice as fast.'),
  C('detonate', 'Detonate', 2, 'attack', 'uncommon', 'burst', { dmgPerEmber: 3, exhaust: true }, { dmgPerEmber: 4 }, 'Every ember, all at once.'),
  C('lantern-oil', 'Lantern Oil', 0, 'skill', 'uncommon', 'vial', { energy: 1, exhaust: true }, { energy: 2 }, 'Burn tomorrow\u2019s light today.'),
  C('riptide', 'Riptide', 2, 'attack', 'uncommon', 'riptide', { dmg: 6, hits: 3 }, { dmg: 7 }, 'It pulls, and pulls, and pulls.'),
  C('iron-keel', 'Iron Keel', 1, 'skill', 'uncommon', 'keel', { block: 6, dex: 1 }, { block: 9 }, 'Ballast against every storm.'),
  C('war-drum', 'War Drum', 1, 'skill', 'uncommon', 'drum', { str: 2, exhaust: true }, { str: 3 }, 'The crew rows to this.'),
  C('mirror-tide', 'Mirror Tide', 1, 'skill', 'uncommon', 'mirror', { block: 5, draw: 1, energy: 1, exhaust: true }, { block: 8 }, 'The water shows you yourself.'),
  C('chain-lightning', 'Storm Chain', 2, 'attack', 'uncommon', 'storm', { dmg: 9, aoe: true, vuln: 1 }, { dmg: 12 }, 'The spire conducts.'),
  C('blood-price', 'Blood Price', 0, 'skill', 'uncommon', 'blood', { self: 3, energy: 2, draw: 1 }, { self: 2 }, 'The bell accepts all currencies.'),
  // --- powers ---
  C('everburning', 'Everburning Wick', 2, 'power', 'uncommon', 'wick', { power: { emberAura: 2 } }, { cost: 1 }, 'It never quite goes out.'),
  C('keepers-stance', 'Keeper\u2019s Stance', 2, 'power', 'uncommon', 'stance', { power: { blockPerTurn: 4 } }, { power: { blockPerTurn: 6 } }, 'Stand where the light stands.'),
  C('thorn-hull', 'Thorn Hull', 1, 'power', 'uncommon', 'thorns', { power: { thorns: 3 } }, { power: { thorns: 5 } }, 'Let them break on you.'),
  C('deep-breath', 'Deep Breath', 2, 'power', 'rare', 'breath', { power: { drawPerTurn: 1 } }, { cost: 1 }, 'One more idea, every turn.'),
  C('second-lantern', 'Second Lantern', 3, 'power', 'rare', 'lantern2', { power: { energyPerTurn: 1 } }, { cost: 2 }, 'Two lights. No shadows.'),
  C('phoenix-rite', 'Phoenix Rite', 2, 'power', 'rare', 'phoenix', { power: { regen: 3, str: 1 } }, { power: { regen: 4, str: 2 } }, 'Ash is just a beginning.'),
  // --- rare attacks & skills ---
  C('cataclysm-bell', 'Cataclysm Bell', 3, 'attack', 'rare', 'cataclysm', { dmg: 16, aoe: true, ember: 3 }, { dmg: 21 }, 'Ring it once. Ring it last.'),
  C('executioner', 'Executioner\u2019s Toll', 2, 'attack', 'rare', 'executioner', { dmg: 10, dmgIfVuln: 14 }, { dmg: 13, dmgIfVuln: 18 }, 'For the marked, the bell is final.'),
  C('tidal-aegis', 'Tidal Aegis', 2, 'skill', 'rare', 'aegis2', { block: 14, draw: 1 }, { block: 18, draw: 2 }, 'The whole sea, held back.'),
  C('starfall', 'Starfall Volley', 2, 'attack', 'rare', 'stars', { dmg: 3, hits: 5 }, { dmg: 4 }, 'Count them as they land.'),
  C('time-keeper', 'Keeper of Hours', 1, 'skill', 'rare', 'hourglass', { draw: 3, energy: 1, exhaust: true }, { draw: 4 }, 'Borrow an hour from the tide.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

let nextUid = 1;
export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up };
}
export function starterDeck() {
  return [
    ...Array.from({ length: 4 }, () => makeCard('wick-strike')),
    ...Array.from({ length: 4 }, () => makeCard('tide-guard')),
    makeCard('spark'),
    makeCard('kindle'),
  ];
}

/** The effective spec of a card instance (upgraded values folded in). */
export function cardSpec(card) {
  const def = CARD_BY_ID[card.id];
  if (!card.up) return { def, cost: def.cost, spec: def.spec };
  const spec = { ...def.spec, ...def.up };
  delete spec.cost;
  return { def, cost: def.up.cost ?? def.cost, spec };
}

export function cardName(card) {
  const def = CARD_BY_ID[card.id];
  return def.name + (card.up ? '+' : '');
}

/** Rules text lines for a card instance, derived from its spec. */
export function cardText(card) {
  const { spec } = cardSpec(card);
  const lines = [];
  if (spec.dmgFromBlock) lines.push('Deal damage equal to', 'your Block.');
  if (spec.dmgPerEmber) lines.push(`Deal ${spec.dmgPerEmber} damage per`, 'Ember on the target.');
  if (spec.dmg) {
    lines.push(spec.hits > 1
      ? `Deal ${spec.dmg} damage ${spec.hits} times${spec.aoe ? ' to ALL' : ''}.`
      : `Deal ${spec.dmg} damage${spec.aoe ? ' to ALL foes' : ''}.`);
  }
  if (spec.dmgIfVuln) lines.push(`+${spec.dmgIfVuln} more if`, 'the target is Vulnerable.');
  if (spec.block) lines.push(`Gain ${spec.block} Block.`);
  if (spec.ember) lines.push(`Apply ${spec.ember} Ember${spec.aoe ? ' to ALL' : ''}.`);
  if (spec.doubleEmber) lines.push('Double the Ember', 'on the target.');
  if (spec.vuln) lines.push(`Apply ${spec.vuln} Vulnerable${spec.aoe ? ' to ALL' : ''}.`);
  if (spec.weak) lines.push(`Apply ${spec.weak} Weak.`);
  if (spec.str) lines.push(`Gain ${spec.str} Strength.`);
  if (spec.dex) lines.push(`Gain ${spec.dex} Dexterity.`);
  if (spec.energy) lines.push(`Gain ${spec.energy} Energy.`);
  if (spec.draw) lines.push(`Draw ${spec.draw} card${spec.draw > 1 ? 's' : ''}.`);
  if (spec.heal) lines.push(`Heal ${spec.heal} HP.`);
  if (spec.self) lines.push(`Lose ${spec.self} HP.`);
  if (spec.power) {
    const p = spec.power;
    if (p.emberAura) lines.push(`At turn start, apply ${p.emberAura}`, 'Ember to ALL foes.');
    if (p.blockPerTurn) lines.push(`At turn start, gain`, `${p.blockPerTurn} Block.`);
    if (p.thorns) lines.push(`Attackers take ${p.thorns} damage.`);
    if (p.drawPerTurn) lines.push('Draw 1 extra card', 'each turn.');
    if (p.energyPerTurn) lines.push('Gain 1 extra Energy', 'each turn.');
    if (p.regen) lines.push(`Heal ${p.regen} HP each turn.`);
    if (p.str) lines.push(`Gain ${p.str} Strength.`);
  }
  if (spec.exhaust) lines.push('Exhaust.');
  return lines;
}

export function needsTarget(card) {
  const { def, spec } = cardSpec(card);
  if (spec.aoe) return false;
  return Boolean(spec.dmg || spec.ember || spec.vuln || spec.weak
    || spec.doubleEmber || spec.dmgFromBlock || spec.dmgPerEmber
    || def.type === 'attack');
}

export const RELICS = [
  { id: 'ember-charm', name: 'Ember Charm', icon: 'flame', text: 'Draw 1 extra card on turn 1.' },
  { id: 'brass-key', name: 'Brass Key', icon: 'key', text: 'Card rewards offer 4 choices.' },
  { id: 'tide-pearl', name: 'Tide Pearl', icon: 'pearl', text: 'Gain 25 gold after each elite.' },
  { id: 'iron-lantern', name: 'Iron Lantern', icon: 'lantern', text: 'Start each combat with 6 Block.' },
  { id: 'gull-feather', name: 'Gull Feather', icon: 'feather', text: 'Heal 4 HP after each combat.' },
  { id: 'captains-coat', name: 'Captain\u2019s Coat', icon: 'coat', text: '+10 Max HP. Heal 10 now.' },
  { id: 'storm-glass', name: 'Storm Glass', icon: 'glass', text: 'Start each combat with 1 Strength.' },
  { id: 'barnacle-plate', name: 'Barnacle Plate', icon: 'plate', text: 'Gain 2 Thorns in combat.' },
  { id: 'coin-purse', name: 'Sunken Purse', icon: 'purse', text: 'Gain 30% more gold.' },
  { id: 'phoenix-down', name: 'Phoenix Down', icon: 'down', text: 'Once: survive death at 15 HP.' },
  { id: 'hourglass', name: 'Tide Hourglass', icon: 'hourglass', text: 'Gain 1 Energy on turn 1.' },
  { id: 'bell-clapper', name: 'Bell Clapper', icon: 'clapper', text: 'Attacks apply 1 Ember.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const POTIONS = [
  { id: 'ember-flask', name: 'Ember Flask', icon: 'flask', color: '#ff7a3c', text: 'Deal 14 damage to ALL foes.' },
  { id: 'guard-draught', name: 'Guard Draught', icon: 'flask', color: '#57c7d4', text: 'Gain 14 Block.' },
  { id: 'vigor-tonic', name: 'Vigor Tonic', icon: 'flask', color: '#f0c674', text: 'Gain 2 Energy. Draw 2.' },
  { id: 'mend-elixir', name: 'Mend Elixir', icon: 'flask', color: '#7fd67f', text: 'Heal 18 HP.' },
];
export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export function rewardPool(rng, ownedRelicIds, count, elite = false) {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const picks = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const rarity = rng.weighted(elite
      ? [['common', 30], ['uncommon', 45], ['rare', 25]]
      : [['common', 58], ['uncommon', 32], ['rare', 10]]);
    const options = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    const card = rng.pick(options.length ? options : pool.filter((c) => !used.has(c.id)));
    used.add(card.id);
    picks.push(makeCard(card.id));
  }
  return picks;
}

export function randomRelic(rng, ownedIds) {
  const options = RELICS.filter((r) => !ownedIds.includes(r.id));
  return options.length ? rng.pick(options) : null;
}
