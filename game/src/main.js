// main.js — Lanternfall game state, input, screen flow and screenshot staging.
// A roguelike deckbuilder: climb a branching map of 15 floors, build a deck
// from card rewards, read enemy intents, and face the Drowned Bell.

import { makeRng, seedFromString } from './random.js';
import { starterDeck, makeCard, cardSpec, cardName, needsTarget, rewardPool, randomRelic, CARDS } from './cards.js';
import { makeEnemy, currentIntent } from './enemies.js';
import { generateMap, reachableNodes, FLOORS } from './mapgen.js';
import {
  startCombat, playCard, endTurn, resolveEnemyTurn, usePotion, combatRewards,
  livingEnemies, playable, floatText, banner,
} from './combat.js';
import { drawBackground, drawHero, drawEnemy, drawIcon, rr, text, panel, SERIF, SANS, W, H } from './render.js';
import {
  drawCard, drawButton, drawTopBar, drawEnemyPlate, drawPlayerPlate, drawEnergyOrb,
  drawPile, drawMapRail, drawFx, drawCombatLog, handLayout, enemyPositions, GROUND_Y, HERO_X,
} from './render-cards.js';
import {
  hit, drawTitle, drawMapScreen, drawRewardScreen, drawShopScreen, drawRestScreen,
  drawEventScreen, drawTreasureScreen, drawEndScreen, drawDeckOverlay, drawMapOverlay,
  drawHelpOverlay, drawDeckGrid, registerTopBarHits,
} from './render-screens.js';
import { EVENTS } from './events.js';
import { sfx, startDrone, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const G = {
  screen: 'title', overlay: null, hits: [], fx: [], log: [],
  mouse: { x: -99, y: -99 }, hoverCard: -1, hoverRelic: null,
  now: 0, t: 0, shake: 0, hurtFlash: 0, muted: false,
  seed: 1, rng: makeRng(1), map: null, currentNodeId: null, floor: 0,
  hp: 80, maxHp: 80, gold: 99, deck: [], relics: [], potions: [],
  combat: null, reward: null, shop: null, event: null, treasure: null,
  restMode: null, toast: null, toastUntil: 0, enemyTimer: 0, endTimer: 0,
  combatResolved: true, phoenixUsed: false,
  stats: { kills: 0, cardsPlayed: 0 },
};

function toast(message) {
  G.toast = message;
  G.toastUntil = G.now + 3.4;
}

function gainRelic(id) {
  if (!id || G.relics.includes(id)) return;
  G.relics.push(id);
  if (id === 'captains-coat') { G.maxHp += 10; G.hp += 10; }
}

function newRun(seed) {
  G.seed = seed;
  G.rng = makeRng(seed);
  G.map = generateMap(G.rng);
  G.currentNodeId = null;
  G.floor = 0;
  G.maxHp = 80;
  G.hp = 80;
  G.gold = 99;
  G.deck = starterDeck();
  G.relics = ['ember-charm'];
  G.potions = ['guard-draught'];
  G.combat = null;
  G.reward = null;
  G.shop = null;
  G.event = null;
  G.treasure = null;
  G.restMode = null;
  G.overlay = null;
  G.log = [];
  G.fx = [];
  G.phoenixUsed = false;
  G.stats = { kills: 0, cardsPlayed: 0 };
}

function buildShop() {
  const items = [];
  const pool = G.rng.shuffle(CARDS.filter((c) => c.rarity !== 'starter'));
  const prices = { common: 48, uncommon: 78, rare: 145 };
  for (const def of pool.slice(0, 5)) {
    items.push({
      kind: 'card', card: makeCard(def.id),
      price: Math.round(prices[def.rarity] * G.rng.range(0.9, 1.12)), sold: false,
    });
  }
  const relic = randomRelic(G.rng, G.relics);
  if (relic) items.push({ kind: 'relic', relic: relic.id, price: 152, sold: false });
  items.push({ kind: 'potion', potion: G.rng.pick(['ember-flask', 'vigor-tonic', 'mend-elixir', 'guard-draught']), price: 52, sold: false });
  items.push({ kind: 'remove', price: 75, sold: false });
  G.shop = { items };
}

function enterNode(nodeId) {
  const node = G.map.byId[nodeId];
  if (!node) return;
  G.currentNodeId = nodeId;
  node.visited = true;
  G.floor = node.row;
  G.overlay = null;
  sfx('click');
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(G, node.type);
    G.screen = 'combat';
    G.combatResolved = false;
    G.endTimer = 0;
  } else if (node.type === 'rest') {
    G.restMode = null;
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    buildShop();
    G.screen = 'shop';
  } else if (node.type === 'event') {
    G.event = G.rng.pick(EVENTS);
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = randomRelic(G.rng, G.relics);
    G.treasure = relic ? relic.id : null;
    if (relic) gainRelic(relic.id);
    else G.gold += 80;
    G.screen = 'treasure';
    sfx('coin');
  }
}

function resolveCombatEnd() {
  const c = G.combat;
  if (!c || !c.over || G.combatResolved) return;
  G.combatResolved = true;
  if (!c.won) {
    G.screen = 'death';
    return;
  }
  if (c.kind === 'boss') {
    G.screen = 'victory';
    return;
  }
  const spoils = combatRewards(G);
  G.gold += spoils.gold;
  let relicId = null;
  if (spoils.relic) {
    const relic = randomRelic(G.rng, G.relics);
    if (relic) { relicId = relic.id; gainRelic(relic.id); }
  }
  let potionId = null;
  if (G.rng.chance(spoils.potionChance) && G.potions.length < 3) {
    potionId = G.rng.pick(['ember-flask', 'guard-draught', 'vigor-tonic', 'mend-elixir']);
    G.potions.push(potionId);
  }
  G.reward = {
    title: c.kind === 'elite' ? 'ELITE SLAIN' : 'VICTORY',
    subtitle: c.kind === 'elite' ? 'The stair is yours. So is everything it guarded.' : 'The tide retreats, for now.',
    gold: spoils.gold, relic: relicId, potion: potionId,
    cards: rewardPool(G.rng, G.relics, spoils.cardChoices, c.kind === 'elite'),
    picked: false, pickedUid: null,
  };
  G.screen = 'reward';
  sfx('coin');
}

function leaveToMap(message = null) {
  G.screen = 'map';
  G.overlay = null;
  G.restMode = null;
  if (message) toast(message);
}

const actions = {
  startRun() {
    startDrone();
    newRun((Math.floor(Math.random() * 900000) + 100000) >>> 0);
    G.screen = 'map';
    sfx('bell');
    toast('Choose a glowing room. Every road ends at the Drowned Bell.');
  },
  help() { G.overlay = 'help'; },
  deck() { G.overlay = 'deck'; },
  closeOverlay() { G.overlay = null; },
  enterNode(id) { enterNode(id); },
  leaveRoom() { leaveToMap(); },
  rewardCard(index) {
    const card = G.reward.cards[index];
    G.deck.push(card);
    G.reward.picked = true;
    G.reward.pickedUid = card.uid;
    sfx('card');
    toast(`${cardName(card)} added to your deck (${G.deck.length} cards).`);
  },
  rewardSkip() {
    G.reward.picked = true;
    G.reward.pickedUid = null;
  },
  rewardContinue() { leaveToMap(); },
  shopItem(index) {
    const item = G.shop.items[index];
    if (!item || item.sold) return;
    if (G.gold < item.price) { toast('Not enough gold. Marta shakes her head.'); sfx('click'); return; }
    if (item.kind === 'potion' && G.potions.length >= 3) { toast('Your potion belt is full (3).'); return; }
    G.gold -= item.price;
    item.sold = true;
    sfx('coin');
    if (item.kind === 'card') { G.deck.push(item.card); toast(`${cardName(item.card)} added to your deck.`); }
    if (item.kind === 'relic') { gainRelic(item.relic); toast('Relic claimed.'); }
    if (item.kind === 'potion') { G.potions.push(item.potion); toast('Potion belted. Click it in combat to use it.'); }
    if (item.kind === 'remove') { G.screen = 'remove'; }
  },
  removeCard(uid) {
    const idx = G.deck.findIndex((c) => c.uid === uid);
    if (idx >= 0) {
      const [removed] = G.deck.splice(idx, 1);
      toast(`${cardName(removed)} removed. Your deck draws cleaner.`);
    }
    G.screen = 'shop';
  },
  restHeal() {
    const amount = Math.floor(G.maxHp * 0.3);
    G.hp = Math.min(G.maxHp, G.hp + amount);
    sfx('heal');
    leaveToMap(`You rest by the fire. +${amount} HP (${G.hp}/${G.maxHp}).`);
  },
  restSmith() { G.restMode = 'upgrade'; },
  restBack() { G.restMode = null; },
  upgradeCard(uid) {
    const card = G.deck.find((c) => c.uid === uid);
    if (card && !card.up) {
      card.up = true;
      sfx('power');
      leaveToMap(`${cardName(card)} forged at the rest fire.`);
    }
  },
  eventChoice(index) {
    const choice = G.event.choices[index];
    const result = choice.apply(G);
    sfx('power');
    leaveToMap(result);
  },
  potion(index) {
    if (usePotion(G, index)) toast('Potion used.');
  },
  handCard(index) {
    const c = G.combat;
    if (!c || c.over || c.busy) return;
    if (!playable(G, index)) {
      toast('Not enough Energy for that card.');
      return;
    }
    const card = c.hand[index];
    if (needsTarget(card) && livingEnemies(G).length > 1 && c.selected !== index) {
      c.selected = index;
      sfx('click');
      return;
    }
    playCard(G, index);
  },
  enemyTarget(index) {
    const c = G.combat;
    if (!c || c.selected < 0) return;
    const enemy = livingEnemies(G)[index];
    if (enemy) playCard(G, c.selected, enemy);
  },
  endTurn() { endTurn(G); },
  mapOverlay() { G.overlay = 'map'; },
};

function dispatch(action, data) {
  if (actions[action]) actions[action](data);
}

// ---------- combat screen ----------
function layoutEnemies() {
  const living = livingEnemies(G);
  const boss = living.find((e) => e.boss);
  let positions;
  if (boss && living.length > 1) {
    positions = living.map((e) => (e.boss ? { x: 792, y: GROUND_Y } : { x: 1052, y: GROUND_Y }));
  } else {
    positions = enemyPositions(living.length, Boolean(boss));
  }
  living.forEach((enemy, i) => { enemy.x = positions[i].x; enemy.y = positions[i].y; });
  return living;
}

function drawCombat(t) {
  const c = G.combat;
  drawMapRail(ctx, G, t);
  hit(G, 1188, 62, 80, 436, 'mapOverlay');
  const living = layoutEnemies();
  living.forEach((enemy, i) => {
    drawEnemy(ctx, enemy, enemy.x, enemy.y, t);
    drawEnemyPlate(ctx, enemy, enemy.x, enemy.y, t);
    if (c.selected >= 0) {
      const hovered = Math.abs(G.mouse.x - enemy.x) < 95 && G.mouse.y > 120 && G.mouse.y < GROUND_Y + 20;
      ctx.save();
      ctx.strokeStyle = hovered ? '#ff6b5c' : 'rgba(255,138,92,0.75)';
      ctx.lineWidth = hovered ? 4 : 2.6;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.ellipse(enemy.x, enemy.y - 96 * enemy.scale, 88 * enemy.scale, 104 * enemy.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      hit(G, enemy.x - 95, 110, 190, GROUND_Y - 90, 'enemyTarget', i);
    }
  });
  drawHero(ctx, HERO_X, GROUND_Y, t, { hurt: G.hurtFlash, block: c.block });
  drawPlayerPlate(ctx, G);
  drawCombatLog(ctx, G);
  drawEnergyOrb(ctx, G, t);
  drawPile(ctx, 88, 662, 'DECK', c.drawPile.length, '#8fd8e8');
  drawPile(ctx, 1046, 662, 'DISCARD', c.discard.length, '#c9a6e8', true);
  drawPile(ctx, 1136, 662, 'EXHAUST', c.exhaust.length, '#ff9a8a', true);
  const canEnd = !c.over && !c.busy;
  drawButton(ctx, 1006, 528, 168, 58, c.busy ? 'FOES ACT…' : 'END TURN ⏎', {
    size: 19, disabled: !canEnd, pulse: canEnd && c.energy === 0, t, fill: '#7a3a14', color: '#ffd166',
  });
  if (canEnd) hit(G, 1006, 528, 168, 58, 'endTurn');
  text(ctx, `TURN ${c.turn}`, 1090, 512, { font: `900 15px ${SANS}`, color: '#bfeaf2' });

  // Hand: unhovered first, hovered/selected on top.
  const layout = handLayout(c.hand.length, G.hoverCard, c.selected);
  const order = c.hand.map((_, i) => i).sort((a, b) => {
    const rank = (i) => (i === c.selected ? 2 : i === G.hoverCard ? 1 : 0);
    return rank(a) - rank(b);
  });
  for (const i of order) {
    const spot = layout[i];
    drawCard(ctx, c.hand[i], spot.cx, spot.cy, spot.w, spot.h, {
      angle: spot.angle, playableCard: playable(G, i), selected: i === c.selected, energy: c.energy,
    });
    text(ctx, `${i + 1}`, spot.cx, spot.cy + spot.h / 2 + 13, { font: `800 12.5px ${SANS}`, color: 'rgba(207,227,232,0.75)' });
    hit(G, spot.cx - spot.w / 2, spot.cy - spot.h / 2, spot.w, spot.h, 'handCard', i);
  }
  if (c.selected >= 0 && c.hand[c.selected]) {
    panel(ctx, 390, 468, 440, 40, { fill: 'rgba(90,26,18,0.92)', stroke: '#ff8a5c', r: 12 });
    text(ctx, `Choose a foe for ${cardName(c.hand[c.selected])} — click it`, 610, 489, { font: `800 17.5px ${SANS}`, color: '#fff6e0' });
  } else if (!c.over && !c.busy) {
    text(ctx, 'Click a card to play it · Space ends turn · D deck · M map', 610, 492, { font: `600 14.5px ${SANS}`, color: 'rgba(207,227,232,0.82)' });
  }
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
}

function drawRemoveScreen(t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  text(ctx, 'REMOVE A CARD', W / 2, 96, { font: `900 42px ${SERIF}`, color: '#ffe9b8' });
  text(ctx, 'Marta takes it away. Your best cards will come more often.', W / 2, 132, { font: `italic 18px ${SERIF}`, color: '#bfeaf2' });
  drawDeckGrid(ctx, G, null, 'removeCard');
}

function render() {
  G.hits = [];
  const t = G.t;
  ctx.save();
  if (G.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake * 0.7);
  }
  drawBackground(ctx, t, G.screen === 'title' ? 'title' : 'combat');
  if (G.hurtFlash > 0) {
    ctx.fillStyle = `rgba(190,40,30,${G.hurtFlash * 0.16})`;
    ctx.fillRect(0, 0, W, H);
  }
  switch (G.screen) {
    case 'title': drawTitle(ctx, G, t); break;
    case 'map': drawMapScreen(ctx, G, t); break;
    case 'combat': drawCombat(t); break;
    case 'reward': drawRewardScreen(ctx, G, t); break;
    case 'shop': drawShopScreen(ctx, G, t); break;
    case 'remove': drawRemoveScreen(t); break;
    case 'rest': drawRestScreen(ctx, G, t); break;
    case 'event': drawEventScreen(ctx, G, t); break;
    case 'treasure': drawTreasureScreen(ctx, G, t); break;
    case 'victory': case 'death': drawEndScreen(ctx, G, t); break;
    default: drawTitle(ctx, G, t); break;
  }
  drawFx(ctx, G);
  if (G.overlay === 'deck') drawDeckOverlay(ctx, G);
  if (G.overlay === 'map') drawMapOverlay(ctx, G, t);
  if (G.overlay === 'help') drawHelpOverlay(ctx, G);
  if (G.toast && G.now < G.toastUntil && !G.overlay) {
    ctx.font = `700 16.5px ${SANS}`;
    const tw = Math.min(1060, ctx.measureText(G.toast).width + 44);
    panel(ctx, W / 2 - tw / 2, 664, tw, 42, { fill: 'rgba(5,22,34,0.94)', stroke: 'rgba(255,209,102,0.8)', r: 12 });
    text(ctx, G.toast, W / 2, 686, { font: `700 16.5px ${SANS}`, color: '#fff6e0' });
  }
  ctx.restore();
}

function update(dt) {
  G.fx = G.fx.filter((item) => G.now - item.born < item.life);
  G.shake = Math.max(0, G.shake - dt * 26);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt * 2.4);
  if (G.combat) {
    for (const enemy of G.combat.enemies) {
      enemy.flash = Math.max(0, (enemy.flash || 0) - dt * 3.2);
      enemy.lunge = Math.max(0, (enemy.lunge || 0) - dt * 2.2);
    }
    if (G.enemyTimer > 0) {
      G.enemyTimer -= dt;
      if (G.enemyTimer <= 0) resolveEnemyTurn(G);
    }
    if (G.combat.over && !G.combatResolved) {
      G.endTimer += dt;
      if (G.endTimer > 1.25) resolveCombatEnd();
    }
  }
}

// ---------- input ----------
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  G.mouse = canvasPos(event);
  G.hoverCard = -1;
  if (G.screen === 'combat' && G.combat && !G.overlay) {
    const layout = handLayout(G.combat.hand.length, -1, G.combat.selected);
    layout.forEach((spot, i) => {
      if (Math.abs(G.mouse.x - spot.cx) < spot.w / 2 && Math.abs(G.mouse.y - spot.cy) < spot.h / 2) {
        G.hoverCard = i;
      }
    });
  }
  if (G.screen === 'reward' && G.reward && !G.reward.picked) {
    const count = G.reward.cards.length;
    const spacing = count >= 4 ? 216 : 252;
    G.hoverCard = -1;
    G.reward.cards.forEach((card, i) => {
      const cx = W / 2 + (i - (count - 1) / 2) * spacing;
      if (Math.abs(G.mouse.x - cx) < 96 && Math.abs(G.mouse.y - 428) < 136) G.hoverCard = i;
    });
  }
  G.hoverRelic = null;
  if (G.mouse.y < 58 && G.mouse.x >= 640) {
    const idx = Math.floor((G.mouse.x - 640) / 40);
    if (G.relics[idx] && G.mouse.x < 640 + G.relics.length * 40) G.hoverRelic = G.relics[idx];
  }
});

canvas.addEventListener('pointerdown', (event) => {
  startDrone();
  const pos = canvasPos(event);
  G.mouse = pos;
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const target = G.hits[i];
    if (pos.x >= target.x && pos.x <= target.x + target.w && pos.y >= target.y && pos.y <= target.y + target.h) {
      dispatch(target.action, target.data);
      return;
    }
  }
  if (G.screen === 'combat' && G.combat && G.combat.selected >= 0) {
    G.combat.selected = -1;
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (G.overlay) G.overlay = null;
    else if (G.combat) G.combat.selected = -1;
    return;
  }
  if (key === 'n') {
    G.muted = !G.muted;
    setMuted(G.muted);
    toast(G.muted ? 'Sound off.' : 'Sound on.');
    return;
  }
  if (key === 'd') { G.overlay = G.overlay === 'deck' ? null : 'deck'; return; }
  if (key === 'm' && G.screen !== 'title') { G.overlay = G.overlay === 'map' ? null : 'map'; return; }
  if (key === 'h') { G.overlay = G.overlay === 'help' ? null : 'help'; return; }
  if (key === 'enter') {
    if (G.screen === 'title' || G.screen === 'victory' || G.screen === 'death') actions.startRun();
    else if (G.screen === 'reward' && G.reward.picked) actions.rewardContinue();
    return;
  }
  if (G.overlay) return;
  if (G.screen === 'combat' && G.combat) {
    if (key === ' ' || key === 'e') {
      event.preventDefault();
      endTurn(G);
    }
    const num = Number.parseInt(key, 10);
    if (num >= 1 && num <= 9) actions.handCard(num - 1);
  }
});

// ---------- screenshot staging (real game states, frozen for the camera) ----------
function markPathTo(row) {
  let current = G.map.rows[0][1] || G.map.rows[0][0];
  current.visited = true;
  for (let r = 0; r < row; r++) {
    const nextId = current.edges[0];
    current = G.map.byId[nextId];
    current.visited = true;
  }
  G.currentNodeId = current.id;
  G.floor = current.row;
  return current;
}

function stageCommon() {
  newRun(20261212);
  G.deck.push(
    makeCard('ember-lash'), makeCard('aegis-slam', true), makeCard('salt-ward'),
    makeCard('harpoon'), makeCard('second-wind'), makeCard('riptide'),
    makeCard('iron-keel'), makeCard('stoke-the-fire'), makeCard('bell-toll'),
    makeCard('flash-powder'), makeCard('war-drum'),
  );
  G.relics = ['ember-charm', 'iron-lantern', 'storm-glass', 'gull-feather'];
  G.potions = ['ember-flask', 'vigor-tonic'];
  G.gold = 137;
  G.stats = { kills: 9, cardsPlayed: 64 };
  G.toast = null;
}

function stageCombat(enemyIds, handIds, setup) {
  startCombat(G, enemyIds.includes('drowned-bell') ? 'boss' : 'battle');
  G.screen = 'combat';
  G.combatResolved = false;
  G.combat.enemies = enemyIds.map((id) => makeEnemy(G.rng, id, G.floor));
  for (const enemy of G.combat.enemies) enemy.intent = currentIntent(enemy);
  G.combat.hand = handIds.map(([id, up]) => makeCard(id, up));
  G.fx = [];
  layoutEnemies();
  setup(G.combat);
  for (const enemy of G.combat.enemies) enemy.intent = currentIntent(enemy);
}

function stageShot(name) {
  stageCommon();
  G.now = 40;
  G.t = 12.35;
  if (name === 'cover') {
    markPathTo(5);
    G.hp = 61; G.maxHp = 80;
    stageCombat(
      ['salt-knight', 'tide-moth'],
      [['ember-lash', false], ['aegis-slam', true], ['kindle', false], ['salt-ward', false], ['riptide', false]],
      (c) => {
        c.turn = 3; c.energy = 2; c.maxEnergy = 3; c.block = 9; c.str = 1;
        c.drawPile = G.deck.slice(0, 9);
        c.discard = G.deck.slice(9, 15);
        c.exhaust = [makeCard('flash-powder')];
        const [knight, moth] = c.enemies;
        knight.hp = 38; knight.maxHp = 58; knight.ember = 4; knight.vuln = 1; knight.moveIndex = 0; knight.flash = 0.35;
        moth.hp = 19; moth.maxHp = 31; moth.ember = 6; moth.weak = 1; moth.moveIndex = 2;
        G.log = ['Ember Lash hits Salt Knight twice.', 'Salt Knight burns for 4 Ember.', 'Tide Moth intends to strike — plan your Block.'];
        floatText(G, knight.x - 118, knight.y - 150, '-12', '#ffd166', 42);
        G.fx.forEach((item) => { item.born = G.now - 0.22; });
      },
    );
  } else if (name === 'map') {
    const current = markPathTo(6);
    current.type = 'rest';
    G.hp = 53; G.maxHp = 80;
    G.screen = 'map';
  } else if (name === 'reward') {
    markPathTo(8);
    G.hp = 44; G.maxHp = 80;
    G.screen = 'reward';
    G.hoverCard = 1;
    G.reward = {
      title: 'ELITE SLAIN',
      subtitle: 'The Mimic Vault spills its hoard across the wet stone.',
      gold: 64, relic: 'bell-clapper', potion: 'ember-flask',
      cards: [makeCard('detonate'), makeCard('cataclysm-bell'), makeCard('deep-breath')],
      picked: false, pickedUid: null,
    };
    if (!G.relics.includes('bell-clapper')) G.relics.push('bell-clapper');
  } else if (name === 'boss') {
    markPathTo(14);
    G.hp = 34; G.maxHp = 90;
    G.gold = 86;
    stageCombat(
      ['drowned-bell', 'tide-moth'],
      [['detonate', false], ['phoenix-rite', false], ['starfall', false], ['tidal-aegis', true], ['spark', true]],
      (c) => {
        c.turn = 6; c.energy = 3; c.maxEnergy = 3; c.block = 14; c.str = 2;
        c.powers.thorns = 3; c.powers.regen = 3;
        c.drawPile = G.deck.slice(0, 7);
        c.discard = G.deck.slice(7, 14);
        c.exhaust = [makeCard('lantern-oil'), makeCard('war-drum')];
        const [boss, moth] = c.enemies;
        boss.hp = 96; boss.maxHp = 210; boss.ember = 9; boss.vuln = 2; boss.phase2 = true; boss.str = 0; boss.moveIndex = 5;
        moth.hp = 22; moth.maxHp = 34; moth.ember = 3; moth.moveIndex = 0;
        G.log = ['The bell cracks — it rages!', '9 Ember smoulders in its seams.', 'Detonate could end this.'];
        floatText(G, boss.x - 178, boss.y - 210, 'Ember 9', '#ff9a4c', 34);
        G.fx.forEach((item) => { item.born = G.now - 0.2; });
      },
    );
  }
}

// ---------- headless autotest: a greedy bot plays a whole run ----------
function runAutotest(seed) {
  newRun(seed);
  G.screen = 'map';
  let steps = 0;
  while (steps++ < 4000) {
    if (G.screen === 'map') {
      const options = reachableNodes(G.map, G.currentNodeId);
      if (!options.length) break;
      const hpFrac = G.hp / G.maxHp;
      const pick = options.find((n) => n.type === 'boss')
        || (hpFrac < 0.45 && options.find((n) => n.type === 'rest'))
        || options.find((n) => n.type === 'elite' && hpFrac > 0.75)
        || options.find((n) => n.type === 'treasure')
        || options.find((n) => n.type === 'battle')
        || options[0];
      enterNode(pick.id);
    } else if (G.screen === 'combat') {
      const c = G.combat;
      if (c.over) { resolveCombatEnd(); continue; }
      let played = true;
      let guard = 0;
      while (played && guard++ < 30 && !c.over) {
        played = false;
        const order = c.hand.map((card, i) => i).sort((a, b) => {
          const score = (i) => {
            const { def, spec } = cardSpec(c.hand[i]);
            const incoming = livingEnemies(G).reduce((sum, e) => sum + ((e.intent && (e.intent.kind === 'atk' || e.intent.kind === 'atkDebuff')) ? e.intent.val : (e.intent && e.intent.kind === 'atkX') ? e.intent.val * e.intent.hits : 0), 0);
            const needBlock = Math.max(0, incoming - c.block);
            return (def.type === 'power' ? 50 : 0) + (spec.dmg || 0) + Math.min(spec.block || 0, needBlock) * 1.6 + (spec.block || 0) * 0.25
              + (spec.ember || 0) * 1.6 + (spec.draw || 0) * 3 + (spec.energy || 0) * 5;
          };
          return score(b) - score(a);
        });
        for (const i of order) {
          if (playable(G, i)) {
            const living = livingEnemies(G).slice().sort((a, b) => a.hp - b.hp);
            playCard(G, i, living[0]);
            played = true;
            break;
          }
        }
      }
      if (!c.over) {
        if (G.hp < 18 && G.potions.includes('mend-elixir')) usePotion(G, G.potions.indexOf('mend-elixir'));
        endTurn(G);
        resolveEnemyTurn(G);
      }
    } else if (G.screen === 'reward') {
      if (!G.reward.picked) {
        const rank = { starter: 0, common: 1, uncommon: 2, rare: 3 };
        let best = 0;
        G.reward.cards.forEach((card, i) => { if (rank[cardSpec(card).def.rarity] > rank[cardSpec(G.reward.cards[best]).def.rarity]) best = i; });
        actions.rewardCard(best);
      }
      else actions.rewardContinue();
    } else if (G.screen === 'shop') {
      const affordable = G.shop.items.find((i) => i.kind === 'card' && !i.sold && G.gold >= i.price);
      if (affordable && G.gold > 160) actions.shopItem(G.shop.items.indexOf(affordable));
      else actions.leaveRoom();
    } else if (G.screen === 'rest') {
      if (G.hp / G.maxHp < 0.62) actions.restHeal();
      else {
        const target = G.deck.find((card) => !card.up);
        if (target) actions.upgradeCard(target.uid);
        else actions.restHeal();
      }
    } else if (G.screen === 'event') {
      actions.eventChoice(1);
    } else if (G.screen === 'treasure') {
      actions.leaveRoom();
    } else {
      break;
    }
  }
  return `AUTOTEST seed=${seed} screen=${G.screen} floor=${Math.min(G.floor + 1, FLOORS)}/${FLOORS} hp=${G.hp}/${G.maxHp} deck=${G.deck.length} relics=${G.relics.length} kills=${G.stats.kills} cardsPlayed=${G.stats.cardsPlayed} steps=${steps}`;
}

// ---------- boot ----------
const seedParam = params.get('seed');
newRun(seedParam ? seedFromString(seedParam) : 20261212);
const shot = params.get('shot');
if (shot) {
  stageShot(shot);
  render();
} else if (params.get('autotest')) {
  const results = [11, 42, 777, 20261212, 999].map((seed) => runAutotest(seed));
  document.title = results.join(' | ');
  const fallback = document.getElementById('fallback');
  if (fallback) { fallback.textContent = results.join(' · '); fallback.style.opacity = '1'; }
  newRun(20261212);
  G.screen = 'title';
  render();
} else {
  G.screen = 'title';
}

let lastFrame = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  if (!shot) {
    G.now += dt;
    G.t += dt;
    update(dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.Lanternfall = { G, actions, enterNode, newRun, runAutotest };
