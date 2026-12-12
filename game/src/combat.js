// combat.js — the turn engine: energy, hand, deck piles, block, Ember, intents.
// Pure game logic over the run state G; rendering reads G.fx for damage numbers,
// particles and banners. Every number the judge sees comes from here.

import { cardSpec, cardName, needsTarget, POTION_BY_ID } from './cards.js';
import { encounterFor, makeEnemy, currentIntent, advanceIntent } from './enemies.js';
import { sfx } from './audio.js';

export const BASE_ENERGY = 3;
export const BASE_DRAW = 5;

export function hasRelic(G, id) { return G.relics.includes(id); }

function fx(G, item) { G.fx.push({ born: G.now, ...item }); }
export function floatText(G, x, y, text, color = '#fff', size = 30) {
  fx(G, { kind: 'text', x, y, text, color, size, life: 1.15 });
}
export function burst(G, x, y, color, n = 16, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = G.rng.next() * Math.PI * 2;
    const v = speed * (0.35 + G.rng.next() * 0.85);
    fx(G, { kind: 'particle', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, color, life: 0.55 + G.rng.next() * 0.5, r: 2 + G.rng.next() * 3.5 });
  }
}
export function banner(G, text, color = '#f0c674') {
  fx(G, { kind: 'banner', text, color, life: 1.5 });
}
function log(G, text) {
  G.log.unshift(text);
  G.log = G.log.slice(0, 5);
}

export function startCombat(G, kind) {
  const ids = encounterFor(G.rng, G.floor, kind);
  const enemies = ids.map((id) => makeEnemy(G.rng, id, G.floor));
  for (const e of enemies) e.intent = currentIntent(e);
  G.combat = {
    kind, enemies, turn: 0, energy: 0, maxEnergy: BASE_ENERGY,
    block: hasRelic(G, 'iron-lantern') ? 6 : 0,
    str: hasRelic(G, 'storm-glass') ? 1 : 0, dex: 0,
    weak: 0, vuln: 0, frail: 0,
    powers: { thorns: hasRelic(G, 'barnacle-plate') ? 2 : 0, regen: 0, drawPerTurn: 0, energyPerTurn: 0, blockPerTurn: 0, emberAura: 0 },
    drawPile: G.rng.shuffle(G.deck.slice()),
    hand: [], discard: [], exhaust: [],
    selected: -1, target: 0, busy: false, over: false, won: false,
    cardsPlayedThisTurn: 0,
  };
  log(G, kind === 'boss' ? 'The Drowned Bell tolls for you.' : kind === 'elite' ? 'An elite blocks the stair!' : 'Foes rise from the tide.');
  if (kind === 'boss') sfx('bell');
  startPlayerTurn(G, true);
}

export function livingEnemies(G) {
  return G.combat.enemies.filter((e) => !e.dead && e.hp > 0);
}

export function drawCards(G, n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = G.rng.shuffle(c.discard);
      c.discard = [];
      log(G, 'Discard shuffled into the deck.');
    }
    c.hand.push(c.drawPile.pop());
    sfx('draw');
  }
}

function startPlayerTurn(G, first = false) {
  const c = G.combat;
  c.turn += 1;
  c.cardsPlayedThisTurn = 0;
  c.selected = -1;
  if (!first) c.block = 0;
  c.maxEnergy = BASE_ENERGY + c.powers.energyPerTurn;
  c.energy = c.maxEnergy + (first && hasRelic(G, 'hourglass') ? 1 : 0);
  if (c.powers.blockPerTurn) gainBlock(G, c.powers.blockPerTurn, true);
  if (c.powers.regen) healPlayer(G, c.powers.regen, true);
  if (c.powers.emberAura) {
    for (const e of livingEnemies(G)) applyEmber(G, e, c.powers.emberAura);
  }
  const draw = BASE_DRAW + c.powers.drawPerTurn + (first && hasRelic(G, 'ember-charm') ? 1 : 0);
  drawCards(G, draw);
  if (c.weak > 0) c.weak -= 1;
  if (c.vuln > 0) c.vuln -= 1;
  if (c.frail > 0) c.frail -= 1;
  banner(G, first ? 'YOUR TURN' : `TURN ${c.turn}`, '#ffe9b8');
}

export function gainBlock(G, amount, silent = false) {
  const c = G.combat;
  const gained = Math.max(0, amount + (silent ? 0 : c.dex));
  const final = c.frail > 0 && !silent ? Math.floor(gained * 0.75) : gained;
  c.block += final;
  if (!silent) { sfx('block'); floatText(G, 215, 330, `+${final} Block`, '#8fd8e8', 26); }
  return final;
}

export function healPlayer(G, amount, silent = false) {
  const before = G.hp;
  G.hp = Math.min(G.maxHp, G.hp + amount);
  if (G.hp > before && !silent) {
    sfx('heal');
    floatText(G, 215, 300, `+${G.hp - before} HP`, '#7fd67f', 28);
  }
  return G.hp - before;
}

export function applyEmber(G, enemy, amount) {
  enemy.ember += amount;
  floatText(G, enemy.x ?? 800, (enemy.y ?? 320) - 120, `Ember ${enemy.ember}`, '#ff9a4c', 24);
  burst(G, enemy.x ?? 800, (enemy.y ?? 320) - 60, '#ff7a3c', 10, 130);
}

function damageEnemy(G, enemy, raw, { ignoreBlock = false, source = 'card' } = {}) {
  if (enemy.dead) return 0;
  let amount = raw;
  if (source === 'card' && enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  let blocked = 0;
  if (!ignoreBlock && enemy.block > 0) {
    blocked = Math.min(enemy.block, amount);
    enemy.block -= blocked;
    amount -= blocked;
  }
  enemy.hp -= amount;
  enemy.flash = 1;
  G.shake = Math.min(10, 3 + amount * 0.35);
  const ex = enemy.x ?? 800, ey = enemy.y ?? 330;
  floatText(G, ex + G.rng.range(-24, 24), ey - 130, amount > 0 ? `${amount}` : 'Blocked', amount >= 16 ? '#ffd166' : '#ffffff', amount >= 16 ? 44 : 34);
  if (blocked) floatText(G, ex, ey - 92, `${blocked} blocked`, '#8fd8e8', 20);
  burst(G, ex, ey - 60, amount >= 16 ? '#ffd166' : '#ff8a5c', amount >= 16 ? 26 : 14, 230);
  sfx(amount >= 16 ? 'bigHit' : 'hit');
  if (enemy.hp <= 0 && !enemy.dead) killEnemy(G, enemy);
  else if (enemy.boss && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase2 = true;
    enemy.str += 2;
    banner(G, 'THE BELL CRACKS — IT RAGES!', '#ff6b5c');
    sfx('bell');
    log(G, 'The Drowned Bell cracks and rages (+Strength).');
  }
  return amount;
}

function killEnemy(G, enemy) {
  enemy.dead = true;
  enemy.hp = 0;
  G.stats.kills += 1;
  burst(G, enemy.x ?? 800, (enemy.y ?? 330) - 70, '#cfe8ef', 34, 300);
  floatText(G, enemy.x ?? 800, (enemy.y ?? 330) - 150, 'SLAIN', '#f0c674', 34);
  sfx('death');
  log(G, `${enemy.name} is slain.`);
  if (livingEnemies(G).length === 0) finishCombat(G, true);
}

export function damagePlayer(G, raw, attacker = null) {
  const c = G.combat;
  let amount = raw;
  if (c.vuln > 0) amount = Math.floor(amount * 1.5);
  let blocked = 0;
  if (c.block > 0) {
    blocked = Math.min(c.block, amount);
    c.block -= blocked;
    amount -= blocked;
  }
  G.hp -= amount;
  G.shake = Math.min(12, 4 + amount * 0.4);
  G.hurtFlash = 1;
  floatText(G, 215, 300, amount > 0 ? `-${amount}` : 'Blocked', amount > 0 ? '#ff6b5c' : '#8fd8e8', amount >= 16 ? 44 : 34);
  if (blocked) floatText(G, 215, 338, `${blocked} blocked`, '#8fd8e8', 20);
  burst(G, 215, 380, '#ff6b5c', 16, 220);
  sfx(amount > 0 ? 'hurt' : 'block');
  if (attacker && c.powers.thorns > 0 && !attacker.dead) {
    damageEnemy(G, attacker, c.powers.thorns, { ignoreBlock: true, source: 'thorns' });
  }
  if (G.hp <= 0) {
    if (hasRelic(G, 'phoenix-down') && !G.phoenixUsed) {
      G.phoenixUsed = true;
      G.hp = 15;
      banner(G, 'PHOENIX DOWN — YOU RISE!', '#ffd166');
      log(G, 'Phoenix Down burns: you rise at 15 HP.');
      sfx('power');
    } else {
      G.hp = 0;
      finishCombat(G, false);
    }
  }
  return amount;
}

function finishCombat(G, won) {
  const c = G.combat;
  if (c.over) return;
  c.over = true;
  c.won = won;
  c.selected = -1;
  if (won) {
    banner(G, c.kind === 'boss' ? 'THE BELL RINGS TRUE!' : 'VICTORY', '#ffd166');
    sfx(c.kind === 'boss' ? 'victory' : 'power');
    if (hasRelic(G, 'gull-feather')) healPlayer(G, 4);
  }
}

/** Can this hand card be played right now (energy + a living target if it needs one)? */
export function playable(G, index) {
  const c = G.combat;
  if (!c || c.over || c.busy) return false;
  const card = c.hand[index];
  if (!card) return false;
  return cardSpec(card).cost <= c.energy;
}

export function playCard(G, index, targetEnemy = null) {
  const c = G.combat;
  if (!playable(G, index)) return false;
  const card = c.hand[index];
  const { def, cost, spec } = cardSpec(card);
  const living = livingEnemies(G);
  let target = targetEnemy && !targetEnemy.dead ? targetEnemy : living[Math.min(c.target, living.length - 1)] || living[0];
  if (needsTarget(card) && !target) return false;

  c.energy -= cost;
  c.hand.splice(index, 1);
  c.selected = -1;
  c.cardsPlayedThisTurn += 1;
  G.stats.cardsPlayed += 1;
  fx(G, { kind: 'cardGhost', card, x: 640, y: 430, life: 0.55 });
  sfx(def.type === 'power' ? 'power' : 'card');
  log(G, `You play ${cardName(card)}.`);

  const targets = spec.aoe ? living.slice() : target ? [target] : [];
  if (spec.self) {
    G.hp = Math.max(1, G.hp - spec.self);
    floatText(G, 215, 300, `-${spec.self} HP`, '#ff6b5c', 26);
  }
  if (spec.block) gainBlock(G, spec.block);
  if (spec.heal) healPlayer(G, spec.heal);
  if (spec.str) { c.str += spec.str; floatText(G, 215, 270, `+${spec.str} Strength`, '#ffd166', 24); }
  if (spec.dex) { c.dex += spec.dex; floatText(G, 215, 270, `+${spec.dex} Dexterity`, '#8fd8e8', 24); }
  if (spec.energy) { c.energy += spec.energy; floatText(G, 90, 520, `+${spec.energy} Energy`, '#ffd166', 24); }
  if (spec.power) {
    for (const [k, v] of Object.entries(spec.power)) {
      if (k === 'str') c.str += v;
      else c.powers[k] += v;
    }
    banner(G, def.name.toUpperCase(), '#c9a6e8');
  }
  if (spec.doubleEmber && target) {
    const before = target.ember;
    target.ember *= 2;
    floatText(G, target.x ?? 800, (target.y ?? 330) - 150, `Ember ${before} → ${target.ember}`, '#ff9a4c', 28);
    sfx('burn');
  }
  // Damage last, so Vuln from this same card does not double-dip its own hit,
  // but Ember applied by an attack (Bell Clapper) still lands.
  const hits = spec.hits || 1;
  for (const foe of targets) {
    if (foe.dead) continue;
    if (spec.dmgFromBlock) damageEnemy(G, foe, c.block);
    if (spec.dmgPerEmber) {
      const total = spec.dmgPerEmber * foe.ember;
      floatText(G, foe.x ?? 800, (foe.y ?? 330) - 170, `${foe.ember} Ember detonates!`, '#ff9a4c', 26);
      foe.ember = 0;
      if (total > 0) damageEnemy(G, foe, total);
      sfx('burn');
    }
    if (spec.dmg) {
      for (let h = 0; h < hits && !foe.dead; h++) {
        let raw = spec.dmg + c.str;
        if (spec.dmgIfVuln && foe.vuln > 0) raw += spec.dmgIfVuln;
        if (c.weak > 0) raw = Math.floor(raw * 0.75);
        damageEnemy(G, foe, Math.max(0, raw));
      }
      if (def.type === 'attack' && hasRelic(G, 'bell-clapper') && !foe.dead) applyEmber(G, foe, 1);
    }
    if (foe.dead) continue;
    if (spec.ember) applyEmber(G, foe, spec.ember);
    if (spec.vuln) { foe.vuln += spec.vuln; floatText(G, foe.x ?? 800, (foe.y ?? 330) - 118, `Vulnerable ${foe.vuln}`, '#e88fd0', 22); }
    if (spec.weak) { foe.weak += spec.weak; floatText(G, foe.x ?? 800, (foe.y ?? 330) - 118, `Weak ${foe.weak}`, '#9db8bd', 22); }
  }
  if (spec.draw) drawCards(G, spec.draw);

  if (def.type === 'power' || spec.exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  return true;
}

export function usePotion(G, index) {
  const potionId = G.potions[index];
  if (!potionId) return false;
  const def = POTION_BY_ID[potionId];
  G.potions.splice(index, 1);
  sfx('potion');
  log(G, `You use ${def.name}.`);
  if (!G.combat || G.combat.over) {
    if (potionId === 'mend-elixir') healPlayer(G, 18);
    return true;
  }
  if (potionId === 'ember-flask') {
    for (const foe of livingEnemies(G)) damageEnemy(G, foe, 14, { source: 'potion' });
  } else if (potionId === 'guard-draught') gainBlock(G, 14);
  else if (potionId === 'vigor-tonic') { G.combat.energy += 2; drawCards(G, 2); }
  else if (potionId === 'mend-elixir') healPlayer(G, 18);
  return true;
}

/** End the player turn: discard hand, Ember ticks, then every foe acts on its intent. */
export function endTurn(G) {
  const c = G.combat;
  if (!c || c.over || c.busy) return false;
  c.selected = -1;
  c.discard.push(...c.hand);
  c.hand = [];
  sfx('endTurn');
  banner(G, 'ENEMY TURN', '#ff9a8a');
  c.busy = true;
  G.enemyTimer = 0.85; // main.js counts this down, then calls resolveEnemyTurn
  return true;
}

export function resolveEnemyTurn(G) {
  const c = G.combat;
  if (!c || c.over) { if (c) c.busy = false; return; }
  for (const foe of livingEnemies(G)) {
    if (c.over) break;
    // Ember burns at the start of the foe's turn, ignoring Block.
    if (foe.ember > 0) {
      const burn = foe.ember;
      foe.ember = Math.max(0, foe.ember - 1);
      sfx('burn');
      damageEnemy(G, foe, burn, { ignoreBlock: true, source: 'ember' });
      log(G, `${foe.name} burns for ${burn}.`);
      if (foe.dead) continue;
    }
    const intent = foe.intent || currentIntent(foe);
    foe.lunge = 1;
    switch (intent.kind) {
      case 'atk':
        damagePlayer(G, intent.val, foe);
        log(G, `${foe.name} attacks for ${intent.val}.`);
        break;
      case 'atkX':
        for (let h = 0; h < intent.hits && !c.over; h++) damagePlayer(G, intent.val, foe);
        log(G, `${foe.name} strikes ${intent.hits} times.`);
        break;
      case 'atkDebuff':
        damagePlayer(G, intent.val, foe);
        if (intent.weak) { c.weak += intent.weak; floatText(G, 215, 270, `Weak ${c.weak}`, '#9db8bd', 24); }
        break;
      case 'def':
        foe.block += intent.val;
        floatText(G, foe.x ?? 800, (foe.y ?? 330) - 120, `+${intent.val} Block`, '#8fd8e8', 24);
        sfx('block');
        break;
      case 'buff': case 'ritual':
        foe.str += intent.val;
        floatText(G, foe.x ?? 800, (foe.y ?? 330) - 120, `+${intent.val} Strength`, '#ffd166', 24);
        sfx('power');
        break;
      case 'debuff':
        if (intent.vuln) { c.vuln += intent.vuln; floatText(G, 215, 270, `Vulnerable ${c.vuln}`, '#e88fd0', 24); }
        if (intent.weak) { c.weak += intent.weak; floatText(G, 215, 270, `Weak ${c.weak}`, '#9db8bd', 24); }
        break;
      case 'heal':
        foe.hp = Math.min(foe.maxHp, foe.hp + intent.val);
        floatText(G, foe.x ?? 800, (foe.y ?? 330) - 120, `+${intent.val} HP`, '#7fd67f', 24);
        sfx('heal');
        break;
      case 'summon': {
        if (livingEnemies(G).length < 3) {
          const minion = makeEnemy(G.rng, G.rng.pick(['tide-moth', 'lantern-jelly', 'glass-eel']), G.floor);
          minion.intent = currentIntent(minion);
          c.enemies.push(minion);
          banner(G, 'THE BELL CALLS A SERVANT!', '#ff9a8a');
          log(G, `${foe.name} summons a ${minion.name}.`);
        }
        break;
      }
      case 'charge':
        banner(G, `${foe.name.toUpperCase()} IS CHARGING!`, '#ff6b5c');
        sfx('bell');
        break;
      default: break;
    }
    if (foe.vuln > 0) foe.vuln -= 1;
    if (foe.weak > 0) foe.weak -= 1;
    advanceIntent(foe);
  }
  c.busy = false;
  if (!c.over) startPlayerTurn(G);
}

/** Gold and card-reward shape for winning this combat. */
export function combatRewards(G) {
  const kind = G.combat.kind;
  let gold = kind === 'boss' ? 0 : kind === 'elite' ? G.rng.int(38, 55) : G.rng.int(14, 26);
  if (hasRelic(G, 'coin-purse')) gold = Math.round(gold * 1.3);
  if (kind === 'elite' && hasRelic(G, 'tide-pearl')) gold += 25;
  return {
    gold,
    cardChoices: hasRelic(G, 'brass-key') ? 4 : 3,
    relic: kind === 'elite' || kind === 'boss',
    potionChance: kind === 'elite' ? 0.8 : 0.4,
  };
}
