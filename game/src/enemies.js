// enemies.js — the drowned things that guard the spire, and what they intend to do.
// Every foe telegraphs its next move: the intent pill is the heart of the planning.

const E = (id, name, art, hp, moves, opts = {}) => ({ id, name, art, hp, moves, ...opts });

// Move kinds: atk (damage), atkX (damage x hits), def (gain block), buff (strength),
// debuff (weak/vuln on you), atkDebuff, heal, summon, charge (big hit next), ritual.
export const ENEMIES = [
  E('tide-moth', 'Tide Moth', 'moth', [28, 34], [
    { kind: 'atk', val: 6 }, { kind: 'debuff', weak: 1 }, { kind: 'atk', val: 8 },
  ], { scale: 0.95 }),
  E('barnacle-brute', 'Barnacle Brute', 'brute', [44, 52], [
    { kind: 'atk', val: 8 }, { kind: 'def', val: 10 }, { kind: 'atk', val: 11 },
  ], { scale: 1.1 }),
  E('glass-eel', 'Glass Eel', 'eel', [24, 30], [
    { kind: 'atkX', val: 3, hits: 3 }, { kind: 'atk', val: 8 }, { kind: 'buff', val: 2 },
  ], { scale: 0.95 }),
  E('drowned-acolyte', 'Drowned Acolyte', 'acolyte', [32, 38], [
    { kind: 'ritual', val: 2 }, { kind: 'atk', val: 6 }, { kind: 'debuff', vuln: 1 }, { kind: 'atk', val: 8 },
  ], { scale: 1.0 }),
  E('reef-crab', 'Reefback Crab', 'crab', [38, 46], [
    { kind: 'def', val: 8 }, { kind: 'atk', val: 10 }, { kind: 'atkX', val: 4, hits: 2 },
  ], { scale: 1.05 }),
  E('lantern-jelly', 'Lantern Jelly', 'jelly', [26, 32], [
    { kind: 'atkDebuff', val: 5, weak: 1 }, { kind: 'heal', val: 6 }, { kind: 'atk', val: 8 },
  ], { scale: 0.95 }),
  E('salt-knight', 'Salt Knight', 'knight', [52, 60], [
    { kind: 'atk', val: 10 }, { kind: 'def', val: 12 }, { kind: 'atkX', val: 5, hits: 2 }, { kind: 'buff', val: 2 },
  ], { scale: 1.12 }),
  E('choir-wraith', 'Choir Wraith', 'wraith', [34, 42], [
    { kind: 'debuff', vuln: 2 }, { kind: 'atk', val: 10 }, { kind: 'atkDebuff', val: 7, weak: 1 },
  ], { scale: 1.0 }),
  // --- elites ---
  E('mimic-vault', 'The Mimic Vault', 'mimic', [86, 94], [
    { kind: 'atk', val: 13 }, { kind: 'def', val: 14 }, { kind: 'atkX', val: 6, hits: 2 }, { kind: 'buff', val: 3 },
  ], { scale: 1.3, elite: true }),
  E('storm-herald', 'Storm Herald', 'herald', [78, 86], [
    { kind: 'atkX', val: 4, hits: 3 }, { kind: 'buff', val: 3 }, { kind: 'atk', val: 16 }, { kind: 'debuff', weak: 2 },
  ], { scale: 1.25, elite: true }),
  E('bell-golem', 'Bell Golem', 'golem', [104, 114], [
    { kind: 'charge' }, { kind: 'atk', val: 22 }, { kind: 'def', val: 16 }, { kind: 'atk', val: 14 },
  ], { scale: 1.35, elite: true }),
  // --- the boss ---
  E('drowned-bell', 'THE DROWNED BELL', 'boss', [210, 210], [
    { kind: 'atk', val: 13 }, { kind: 'summon' }, { kind: 'atkX', val: 5, hits: 3 },
    { kind: 'debuff', vuln: 2 }, { kind: 'charge' }, { kind: 'atk', val: 26 },
    { kind: 'def', val: 20 }, { kind: 'buff', val: 3 },
  ], { scale: 1.62, boss: true }),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

const NORMAL = ENEMIES.filter((e) => !e.elite && !e.boss).map((e) => e.id);
const ELITES = ENEMIES.filter((e) => e.elite).map((e) => e.id);

/** Which foes wait in a room, scaled by how deep into the spire you are. */
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['drowned-bell'];
  if (kind === 'elite') return [rng.pick(ELITES)];
  const early = ['tide-moth', 'glass-eel', 'barnacle-brute', 'lantern-jelly', 'reef-crab'];
  const pool = floor <= 2 ? early : NORMAL;
  const roll = rng.next();
  if (floor <= 1 || roll < 0.45) return [rng.pick(pool)];
  if (roll < 0.90 || floor < 6) return [rng.pick(pool), rng.pick(pool)];
  return [rng.pick(pool), rng.pick(pool), rng.pick(early)];
}

export function makeEnemy(rng, id, floor) {
  const def = ENEMY_BY_ID[id];
  const depthBonus = def.boss ? 0 : Math.floor(floor * (def.elite ? 0.8 : 1.0));
  const hp = rng.int(def.hp[0], def.hp[1]) + depthBonus;
  return {
    uid: Math.floor(rng.next() * 1e9),
    id, name: def.name, art: def.art, scale: def.scale,
    elite: Boolean(def.elite), boss: Boolean(def.boss),
    hp, maxHp: hp, block: 0,
    str: 0, vuln: 0, weak: 0, ember: 0,
    moveIndex: rng.int(0, def.moves.length - 1),
    intent: null, phase2: false, flash: 0, lunge: 0, dead: false,
  };
}

/** The telegraphed next move, with strength and phase folded in. */
export function currentIntent(enemy) {
  const def = ENEMY_BY_ID[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  const bonus = enemy.str + (enemy.phase2 ? 3 : 0);
  const intent = { ...move };
  if (move.kind === 'atk' || move.kind === 'atkX' || move.kind === 'atkDebuff') {
    intent.val = Math.max(1, Math.round((move.val + bonus) * (enemy.weak > 0 ? 0.75 : 1)));
  }
  return intent;
}

export function intentLabel(intent) {
  switch (intent.kind) {
    case 'atk': return { icon: 'sword', text: `ATK ${intent.val}`, danger: intent.val >= 16 };
    case 'atkX': return { icon: 'swords', text: `ATK ${intent.val}×${intent.hits}`, danger: intent.val * intent.hits >= 18 };
    case 'atkDebuff': return { icon: 'sword', text: `ATK ${intent.val} + Weak`, danger: false };
    case 'def': return { icon: 'shield', text: `DEF ${intent.val}`, danger: false };
    case 'buff': return { icon: 'up', text: `STR +${intent.val}`, danger: false };
    case 'ritual': return { icon: 'up', text: `RITUAL +${intent.val}`, danger: false };
    case 'debuff': return { icon: 'hex', text: intent.vuln ? `VULN ${intent.vuln}` : `WEAK ${intent.weak}`, danger: false };
    case 'heal': return { icon: 'plus', text: `HEAL ${intent.val}`, danger: false };
    case 'summon': return { icon: 'bell', text: 'SUMMON', danger: true };
    case 'charge': return { icon: 'charge', text: 'CHARGING…', danger: true };
    default: return { icon: '?', text: '?', danger: false };
  }
}

export function advanceIntent(enemy) {
  const def = ENEMY_BY_ID[enemy.id];
  enemy.moveIndex = (enemy.moveIndex + 1) % def.moves.length;
  enemy.intent = currentIntent(enemy);
}
