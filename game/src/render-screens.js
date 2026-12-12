// render-screens.js — title, the branching spire map, rewards, shop, rest site,
// mystery events, treasure, run endings and overlays. Each screen registers
// click targets into G.hits; main.js dispatches the actions.

import { cardName, RELIC_BY_ID, POTION_BY_ID, CARDS } from './cards.js';
import { NODE_TYPES, nodePos, reachableNodes, FLOORS } from './mapgen.js';
import { rr, text, panel, drawIcon, drawHero, drawEnemy, SERIF, SANS, W, H } from './render.js';
import { drawCard, drawButton, drawTopBar } from './render-cards.js';

export function hit(G, x, y, w, h, action, data = null) {
  G.hits.push({ x, y, w, h, action, data });
}

function screenTitle(ctx, title, subtitle, color = '#ffe9b8') {
  text(ctx, title, W / 2, 96, { font: `900 46px ${SERIF}`, color });
  if (subtitle) text(ctx, subtitle, W / 2, 132, { font: `italic 19px ${SERIF}`, color: '#bfeaf2' });
}

export function drawTitle(ctx, G, t) {
  drawHero(ctx, 250, 560, t, {});
  const boss = { art: 'boss', scale: 1.5, uid: 7, flash: 0, lunge: 0, ember: 0, phase2: false };
  drawEnemy(ctx, boss, 1035, 560, t);
  text(ctx, 'LANTERNFALL', W / 2, 168, { font: `900 92px ${SERIF}`, color: '#ffe9b8' });
  text(ctx, '— Deck of the Drowned Bell —', W / 2, 228, { font: `italic 700 30px ${SERIF}`, color: '#8fd8e8' });
  panel(ctx, 372, 262, 536, 118, { fill: 'rgba(5,20,30,0.78)', r: 16 });
  const lines = [
    'The tide drowned the spire. Its bell still tolls below.',
    'Climb 15 floors of branching rooms with a deck you build',
    'as you go: read every foe\u2019s intent, spend your Energy,',
    'stack Ember, and ring the bell true — or join the choir.',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 292 + i * 24, { font: `600 17.5px ${SANS}`, color: '#eef6f2' }));
  drawButton(ctx, 490, 412, 300, 62, 'BEGIN THE DESCENT', { size: 21, pulse: true, t, fill: '#7a3a14', color: '#ffd166' });
  hit(G, 490, 412, 300, 62, 'startRun');
  drawButton(ctx, 520, 490, 240, 50, 'HOW TO PLAY', { size: 17 });
  hit(G, 520, 490, 240, 50, 'help');
  const features = ['Branching map · 15 floors', '30+ cards · relics · potions', 'Elites, shops, rests, events', 'One boss: the Drowned Bell'];
  features.forEach((f, i) => {
    const x = 250 + i * 260;
    drawIcon(ctx, ['bell', 'flame', 'coin', 'skull'][i], x - 92, 618, 11, '#f0c674');
    text(ctx, f, x + 8, 619, { font: `700 15.5px ${SANS}`, color: '#cfe3e8' });
  });
  text(ctx, 'Mouse + keyboard · Enter begins · H help · N sound', W / 2, 662, { font: `600 15px ${SANS}`, color: 'rgba(207,227,232,0.8)' });
  text(ctx, `Run seed ${G.seed}`, W / 2, 692, { font: `600 13px ${SANS}`, color: 'rgba(157,184,189,0.75)' });
}

export function drawMapNodes(ctx, G, rect, t, interactive) {
  const reachable = interactive ? reachableNodes(G.map, G.currentNodeId) : [];
  const reachableIds = new Set(reachable.map((n) => n.id));
  // Roads first, travelled road in gold.
  for (const node of G.map.nodes) {
    const from = nodePos(node, rect);
    for (const edgeId of node.edges) {
      const toNode = G.map.byId[edgeId];
      const to = nodePos(toNode, rect);
      const travelled = node.visited && toNode.visited;
      const open = node.id === G.currentNodeId && reachableIds.has(edgeId);
      ctx.save();
      ctx.strokeStyle = travelled ? 'rgba(255,209,102,0.95)' : open ? 'rgba(143,216,232,0.9)' : 'rgba(170,205,215,0.30)';
      ctx.lineWidth = travelled || open ? 4 : 2.4;
      ctx.setLineDash(travelled || open ? [] : [6, 7]);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.restore();
    }
  }
  for (const node of G.map.nodes) {
    const p = nodePos(node, rect);
    const meta = NODE_TYPES[node.type];
    const isBoss = node.type === 'boss';
    const r = isBoss ? 27 : 16.5;
    const isReachable = reachableIds.has(node.id);
    const isCurrent = node.id === G.currentNodeId;
    if (isReachable) {
      const pulse = r + 7 + Math.sin(t * 5 + node.id) * 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3.5; ctx.stroke();
      const glow = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, pulse + 22);
      glow.addColorStop(0, 'rgba(255,209,102,0.35)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow; ctx.fillRect(p.x - pulse - 24, p.y - pulse - 24, (pulse + 24) * 2, (pulse + 24) * 2);
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(p.x - r * 0.4, p.y - r * 0.4, 3, p.x, p.y, r);
    g.addColorStop(0, node.visited ? '#6e5a2e' : '#1d4258');
    g.addColorStop(1, node.visited ? '#3d3016' : '#0c2739');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = isCurrent ? 4 : 2.6;
    ctx.strokeStyle = isCurrent ? '#ffd166' : meta.color;
    ctx.stroke();
    drawIcon(ctx, meta.icon, p.x, p.y, isBoss ? 16 : 9.5, node.visited ? '#ffe9b8' : meta.color);
    if (isBoss) text(ctx, 'THE DROWNED BELL', p.x + r + 12, p.y, { font: `900 16px ${SERIF}`, color: '#ff8a7a', align: 'left' });
    if (isReachable) {
      ctx.font = `800 14.5px ${SANS}`;
      const labelW = ctx.measureText(meta.label).width + 22;
      panel(ctx, p.x - labelW / 2, p.y + r + 5, labelW, 25, { fill: 'rgba(42,33,20,0.95)', stroke: '#ffd166', r: 12 });
      text(ctx, meta.label, p.x, p.y + r + 18, { font: `800 14.5px ${SANS}`, color: '#ffe9b8' });
      if (interactive) hit(G, p.x - r - 8, p.y - r - 8, (r + 8) * 2, (r + 8) * 2, 'enterNode', node.id);
    }
    if (isCurrent) {
      // Wren's marker.
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r - 22);
      ctx.lineTo(p.x - 9, p.y - r - 38);
      ctx.lineTo(p.x + 9, p.y - r - 38);
      ctx.closePath();
      ctx.fillStyle = '#ffd166'; ctx.fill();
    }
  }
}

export function drawMapScreen(ctx, G, t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  panel(ctx, 56, 70, 792, 622, { fill: 'rgba(5,22,34,0.86)', r: 18 });
  text(ctx, 'THE DROWNED SPIRE', 452, 98, { font: `900 30px ${SERIF}`, color: '#ffe9b8' });
  text(ctx, 'Choose your road — every path ends at the bell', 452, 126, { font: `italic 16.5px ${SERIF}`, color: '#bfeaf2' });
  drawMapNodes(ctx, G, { x: 116, y: 152, w: 672, h: 512 }, t, true);
  // Side panel: legend + run state.
  panel(ctx, 872, 70, 352, 622, { fill: 'rgba(5,22,34,0.88)', r: 18 });
  text(ctx, 'CHOOSE A ROOM', 1048, 104, { font: `900 22px ${SERIF}`, color: '#ffd166' });
  text(ctx, 'Glowing rooms are within reach.', 1048, 132, { font: `600 15.5px ${SANS}`, color: '#cfe3e8' });
  let ly = 172;
  for (const [type, meta] of Object.entries(NODE_TYPES)) {
    ctx.beginPath(); ctx.arc(916, ly, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#102c3d'; ctx.fill();
    ctx.lineWidth = 2.2; ctx.strokeStyle = meta.color; ctx.stroke();
    drawIcon(ctx, meta.icon, 916, ly, 10, meta.color);
    const blurb = {
      battle: 'Win a card + gold', elite: 'Hard fight, win a relic', rest: 'Heal or upgrade a card',
      shop: 'Spend gold, remove cards', event: 'A gamble with the tide', treasure: 'A free relic',
      boss: 'Ring it true. End the run.',
    }[type];
    text(ctx, meta.label, 946, ly - 8, { font: `800 16px ${SANS}`, color: '#fff6e0', align: 'left' });
    text(ctx, blurb, 946, ly + 11, { font: `600 13.5px ${SANS}`, color: '#9db8bd', align: 'left' });
    ly += 47;
  }
  panel(ctx, 896, 512, 304, 104, { fill: 'rgba(10,36,52,0.9)', stroke: 'rgba(140,200,212,0.4)', r: 13 });
  text(ctx, `Deck ${G.deck.length} cards · ${G.relics.length} relics`, 1048, 538, { font: `800 16px ${SANS}`, color: '#fff6e0' });
  text(ctx, `${G.stats.kills} foes slain · ${G.stats.cardsPlayed} cards played`, 1048, 564, { font: `600 14.5px ${SANS}`, color: '#cfe3e8' });
  text(ctx, 'D deck · M map · H help', 1048, 592, { font: `600 14px ${SANS}`, color: '#9db8bd' });
  drawButton(ctx, 946, 632, 204, 44, 'VIEW DECK (D)', { size: 15.5 });
  hit(G, 946, 632, 204, 44, 'deck');
}

export function registerTopBarHits(G) {
  hit(G, 512, 15, 104, 36, 'deck');
  for (let i = 0; i < 3; i++) {
    if (G.potions[i]) hit(G, 1046 + i * 46, 14, 38, 38, 'potion', i);
  }
}

export function drawRewardScreen(ctx, G, t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  const reward = G.reward;
  screenTitle(ctx, reward.title, reward.subtitle, '#ffd166');
  // Spoils row.
  const spoils = [];
  if (reward.gold) spoils.push({ icon: 'coin', color: '#ffd166', label: `+${reward.gold} gold` });
  if (reward.relic) spoils.push({ icon: 'bell', color: '#ffe9b8', label: RELIC_BY_ID[reward.relic].name, sub: RELIC_BY_ID[reward.relic].text });
  if (reward.potion) spoils.push({ icon: 'flask', color: POTION_BY_ID[reward.potion].color, label: POTION_BY_ID[reward.potion].name, sub: POTION_BY_ID[reward.potion].text });
  const spoilW = Math.min(300, 880 / Math.max(1, spoils.length));
  let sx = W / 2 - (spoilW * spoils.length) / 2;
  for (const spoil of spoils) {
    panel(ctx, sx + 7, 156, spoilW - 14, 64, { fill: 'rgba(42,33,20,0.92)', stroke: 'rgba(255,209,102,0.75)', r: 13 });
    drawIcon(ctx, spoil.icon, sx + 40, 188, 17, spoil.color);
    text(ctx, spoil.label, sx + spoilW / 2 + 18, spoil.sub ? 179 : 189, { font: `800 17.5px ${SANS}`, color: '#fff6e0' });
    if (spoil.sub) text(ctx, spoil.sub, sx + spoilW / 2 + 18, 202, { font: `600 13px ${SANS}`, color: '#cfe3e8' });
    sx += spoilW;
  }
  text(ctx, reward.picked ? 'Added to your deck.' : 'Choose a card to add to your deck', W / 2, 262, { font: `700 21px ${SERIF}`, color: '#fff6e0' });
  const count = reward.cards.length;
  const spacing = count >= 4 ? 216 : 252;
  reward.cards.forEach((card, i) => {
    const cx = W / 2 + (i - (count - 1) / 2) * spacing;
    const hovered = G.hoverCard === i && !reward.picked;
    const lift = hovered ? 16 : 0;
    const w = hovered ? 192 : 182, h = hovered ? 268 : 254;
    if (reward.picked && reward.pickedUid !== card.uid) {
      drawCard(ctx, card, cx, 440, w, h, { alpha: 0.35 });
    } else {
      drawCard(ctx, card, cx, 440 - lift, w, h, { selected: reward.pickedUid === card.uid });
    }
    if (!reward.picked) hit(G, cx - w / 2, 440 - lift - h / 2, w, h, 'rewardCard', i);
  });
  if (reward.picked) {
    drawButton(ctx, 520, 606, 240, 56, 'CONTINUE  →', { size: 19, pulse: true, t, fill: '#7a3a14', color: '#ffd166' });
    hit(G, 520, 606, 240, 56, 'rewardContinue');
  } else {
    drawButton(ctx, 530, 606, 220, 52, 'SKIP CARD', { size: 17 });
    hit(G, 530, 606, 220, 52, 'rewardSkip');
  }
}

export function drawShopScreen(ctx, G, t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  screenTitle(ctx, 'THE SUNKEN MARKET', '“Everything here was someone\u2019s, once.” — Marta, who is not drowned, probably');
  const shop = G.shop;
  // Merchant.
  ctx.save();
  ctx.translate(150, 430);
  ctx.beginPath(); ctx.ellipse(0, -40, 74, 108, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4a2e4e'; ctx.fill();
  ctx.beginPath(); ctx.arc(0, -128, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#d9a37e'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -158, 76, 18, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2e5c50'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-34, -160); ctx.quadraticCurveTo(0, -212, 34, -160); ctx.closePath();
  ctx.fillStyle = '#2e5c50'; ctx.fill();
  drawIcon(ctx, 'coin', 0, -186, 11, '#ffd166');
  ctx.fillStyle = '#22303a';
  ctx.beginPath(); ctx.arc(-14, -130, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, -130, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -112, 13, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
  text(ctx, 'MARTA', 150, 540, { font: `900 17px ${SERIF}`, color: '#ffe9b8' });
  drawIcon(ctx, 'coin', 118, 572, 12, '#ffd166');
  text(ctx, `${G.gold} gold`, 170, 573, { font: `900 19px ${SANS}`, color: '#ffe9b8', align: 'left' });

  const cardItems = shop.items.filter((i) => i.kind === 'card');
  cardItems.forEach((item, i) => {
    const cx = 400 + i * 176;
    const afford = G.gold >= item.price && !item.sold;
    drawCard(ctx, item.card, cx, 356, 158, 220, { alpha: item.sold ? 0.3 : 1, playableCard: afford });
    if (item.sold) text(ctx, 'SOLD', cx, 356, { font: `900 30px ${SERIF}`, color: '#ffd166' });
    panel(ctx, cx - 52, 478, 104, 38, { fill: afford ? 'rgba(42,33,20,0.95)' : 'rgba(30,36,42,0.9)', stroke: afford ? '#ffd166' : 'rgba(150,170,178,0.4)', r: 11 });
    drawIcon(ctx, 'coin', cx - 28, 497, 11, '#ffd166');
    text(ctx, `${item.price}`, cx + 14, 498, { font: `900 19px ${SANS}`, color: afford ? '#ffe9b8' : '#8aa0a8' });
    if (!item.sold) hit(G, cx - 79, 246, 158, 270, 'shopItem', shop.items.indexOf(item));
  });
  // Services row: relic, potion, card removal.
  const services = shop.items.filter((i) => i.kind !== 'card');
  services.forEach((item, i) => {
    const x = 330 + i * 292, y = 540;
    const afford = G.gold >= item.price && !item.sold;
    panel(ctx, x, y, 272, 92, { fill: 'rgba(5,22,34,0.92)', stroke: afford ? 'rgba(255,209,102,0.7)' : 'rgba(150,170,178,0.35)', r: 14 });
    const icon = item.kind === 'relic' ? 'flame' : item.kind === 'potion' ? 'flask' : 'sword';
    const name = item.kind === 'relic' ? RELIC_BY_ID[item.relic].name
      : item.kind === 'potion' ? POTION_BY_ID[item.potion].name : 'Remove a Card';
    const sub = item.kind === 'relic' ? RELIC_BY_ID[item.relic].text
      : item.kind === 'potion' ? POTION_BY_ID[item.potion].text : 'Thin your deck. Draw better.';
    drawIcon(ctx, icon, x + 42, y + 42, 20, afford ? '#ffe9b8' : '#8aa0a8');
    text(ctx, item.sold ? 'SOLD' : name, x + 76, y + 28, { font: `800 17.5px ${SANS}`, color: afford ? '#fff6e0' : '#8aa0a8', align: 'left' });
    text(ctx, sub, x + 76, y + 52, { font: `600 13px ${SANS}`, color: '#9db8bd', align: 'left' });
    drawIcon(ctx, 'coin', x + 88, y + 76, 10, '#ffd166');
    text(ctx, `${item.price}`, x + 106, y + 77, { font: `900 16.5px ${SANS}`, color: afford ? '#ffe9b8' : '#8aa0a8', align: 'left' });
    if (!item.sold) hit(G, x, y, 272, 92, 'shopItem', shop.items.indexOf(item));
  });
  drawButton(ctx, 64, 632, 210, 52, 'LEAVE  →', { size: 18, pulse: true, t });
  hit(G, 64, 632, 210, 52, 'leaveRoom');
}

export function drawRestScreen(ctx, G, t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  if (G.restMode === 'upgrade') {
    screenTitle(ctx, 'SMITH YOUR DECK', 'Choose a card to upgrade (+). It keeps its name and gains its strength.');
    drawDeckGrid(ctx, G, (card) => !card.up, 'upgradeCard');
    drawButton(ctx, 64, 632, 190, 50, '← BACK', { size: 16.5 });
    hit(G, 64, 632, 190, 50, 'restBack');
    return;
  }
  screenTitle(ctx, 'REST SITE', 'A dry ledge, a small fire, and a moment the tide cannot take.');
  // Campfire.
  const fx0 = W / 2, fy = 452;
  ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx0 - 74, fy + 34); ctx.lineTo(fx0 + 70, fy + 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx0 + 74, fy + 34); ctx.lineTo(fx0 - 70, fy + 10); ctx.stroke();
  const glow = ctx.createRadialGradient(fx0, fy - 30, 8, fx0, fy - 30, 190);
  glow.addColorStop(0, 'rgba(255,170,70,0.55)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow; ctx.fillRect(fx0 - 200, fy - 230, 400, 400);
  for (let i = 0; i < 5; i++) {
    const fh = 74 + Math.sin(t * 9 + i * 1.7) * 16 - i * 9;
    ctx.beginPath();
    ctx.moveTo(fx0 - 40 + i * 20, fy + 16);
    ctx.quadraticCurveTo(fx0 - 52 + i * 20, fy - fh * 0.5, fx0 - 34 + i * 20 + Math.sin(t * 7 + i) * 7, fy - fh);
    ctx.quadraticCurveTo(fx0 - 18 + i * 20, fy - fh * 0.5, fx0 - 24 + i * 20, fy + 16);
    ctx.closePath();
    ctx.fillStyle = ['#ff7a3c', '#ff9a4c', '#ffb45c', '#ffd98a', '#ff8a3c'][i];
    ctx.globalAlpha = 0.92;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  drawHero(ctx, 300, 520, t, {});
  const healAmount = Math.floor(G.maxHp * 0.3);
  const choices = [
    { x: 430, icon: 'plus', color: '#7fd67f', title: 'REST', lines: [`Heal ${healAmount} HP`, `(${G.hp} → ${Math.min(G.maxHp, G.hp + healAmount)})`], action: 'restHeal' },
    { x: 690, icon: 'sword', color: '#ffd166', title: 'SMITH', lines: ['Upgrade a card', 'to its + version'], action: 'restSmith' },
  ];
  for (const choice of choices) {
    panel(ctx, choice.x, 520, 230, 132, { fill: 'rgba(5,22,34,0.92)', stroke: choice.color, r: 16, lw: 2.6 });
    drawIcon(ctx, choice.icon, choice.x + 115, 562, 20, choice.color);
    text(ctx, choice.title, choice.x + 115, 600, { font: `900 23px ${SERIF}`, color: '#fff6e0' });
    text(ctx, choice.lines.join(' '), choice.x + 115, 628, { font: `700 15px ${SANS}`, color: '#cfe3e8' });
    hit(G, choice.x, 520, 230, 132, choice.action);
  }
  text(ctx, 'One choice, then the road again.', W / 2, 690, { font: `italic 15.5px ${SERIF}`, color: '#9db8bd' });
}

export function drawDeckGrid(ctx, G, filter, action) {
  const cards = G.deck.slice().sort((a, b) => cardName(a).localeCompare(cardName(b)));
  const cols = cards.length > 18 ? 9 : 8;
  const w = cols === 9 ? 118 : 132;
  const h = w * 1.4;
  const spacingX = w + 14;
  const startX = W / 2 - ((cols - 1) * spacingX) / 2;
  cards.forEach((card, i) => {
    const cx = startX + (i % cols) * spacingX;
    const cy = 252 + Math.floor(i / cols) * (h + 16);
    const enabled = !filter || filter(card);
    drawCard(ctx, card, cx, cy, w, h, { alpha: enabled ? 1 : 0.38, playableCard: enabled });
    if (enabled && action) hit(G, cx - w / 2, cy - h / 2, w, h, action, card.uid);
  });
}

export function drawEventScreen(ctx, G, t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  const ev = G.event;
  screenTitle(ctx, ev.title, null, '#d9c2f2');
  panel(ctx, 290, 150, 700, 196, { fill: 'rgba(16,24,44,0.9)', stroke: 'rgba(183,156,224,0.65)', r: 18 });
  drawIcon(ctx, 'question', W / 2, 196, 24, '#d9c2f2');
  ev.body.forEach((line, i) => text(ctx, line, W / 2, 244 + i * 27, { font: `600 18.5px ${SERIF}`, color: '#eef2f8' }));
  ev.choices.forEach((choice, i) => {
    const y = 386 + i * 92;
    panel(ctx, 340, y, 600, 76, { fill: 'rgba(5,22,34,0.92)', stroke: 'rgba(183,156,224,0.6)', r: 15, lw: 2.4 });
    text(ctx, choice.label, W / 2, y + 27, { font: `800 19.5px ${SANS}`, color: '#fff6e0' });
    text(ctx, choice.sub, W / 2, y + 53, { font: `600 14.5px ${SANS}`, color: '#b8cdd2' });
    hit(G, 340, y, 600, 76, 'eventChoice', i);
  });
}

export function drawTreasureScreen(ctx, G, t) {
  drawTopBar(ctx, G, t);
  registerTopBarHits(G);
  screenTitle(ctx, 'A DROWNED VAULT', 'Something glitters that the tide could not keep.', '#ffd166');
  const cx = W / 2, cy = 400 + Math.sin(t * 2) * 5;
  const glow = ctx.createRadialGradient(cx, cy - 40, 10, cx, cy - 40, 260);
  glow.addColorStop(0, 'rgba(255,209,102,0.5)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow; ctx.fillRect(cx - 270, cy - 310, 540, 540);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(2.6, 2.6);
  drawIcon(ctx, 'chest', 0, 0, 52, '#c98a3c');
  ctx.restore();
  if (G.treasure) {
    panel(ctx, 390, 512, 500, 78, { fill: 'rgba(42,33,20,0.94)', stroke: '#ffd166', r: 15 });
    drawIcon(ctx, 'flame', 448, 551, 20, '#ffe9b8');
    text(ctx, RELIC_BY_ID[G.treasure].name, 660, 538, { font: `900 22px ${SERIF}`, color: '#fff6e0' });
    text(ctx, RELIC_BY_ID[G.treasure].text, 660, 566, { font: `600 15.5px ${SANS}`, color: '#cfe3e8' });
  }
  drawButton(ctx, 505, 618, 270, 56, 'TAKE IT & GO  →', { size: 18.5, pulse: true, t, fill: '#7a3a14', color: '#ffd166' });
  hit(G, 505, 618, 270, 56, 'leaveRoom');
}

export function drawEndScreen(ctx, G, t) {
  const won = G.screen === 'victory';
  if (won) {
    drawHero(ctx, W / 2, 470, t, {});
    const glow = ctx.createRadialGradient(W / 2, 330, 20, W / 2, 330, 420);
    glow.addColorStop(0, 'rgba(255,217,138,0.4)'); glow.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
  text(ctx, won ? 'THE BELL RINGS TRUE' : 'THE TIDE TAKES YOU', W / 2, 116, { font: `900 58px ${SERIF}`, color: won ? '#ffd166' : '#ff8a7a' });
  text(ctx, won
    ? 'Dawn breaks over a spire that remembers dry land. You kept the light.'
    : 'Your lantern sinks, still burning, to join the choir below.', W / 2, 162, { font: `italic 20px ${SERIF}`, color: '#bfeaf2' });
  panel(ctx, 390, 470, 500, 132, { fill: 'rgba(5,22,34,0.9)', r: 16 });
  const stats = [
    `Floors climbed: ${Math.min(G.floor + 1, FLOORS)} / ${FLOORS}`,
    `Foes slain: ${G.stats.kills} · Cards played: ${G.stats.cardsPlayed}`,
    `Deck: ${G.deck.length} cards · Relics: ${G.relics.length} · Gold: ${G.gold}`,
    `Seed ${G.seed} — every run deals a different road.`,
  ];
  stats.forEach((line, i) => text(ctx, line, W / 2, 500 + i * 27, { font: `700 16.5px ${SANS}`, color: '#eef6f2' }));
  drawButton(ctx, 490, 628, 300, 56, 'NEW RUN  (ENTER)', { size: 19, pulse: true, t, fill: '#7a3a14', color: '#ffd166' });
  hit(G, 490, 628, 300, 56, 'startRun');
}

export function drawDeckOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(2,10,16,0.82)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK — ${G.deck.length} CARDS`, W / 2, 66, { font: `900 34px ${SERIF}`, color: '#ffe9b8' });
  const counts = {};
  for (const card of G.deck) {
    const def = CARDS.find((c) => c.id === card.id);
    counts[def.type] = (counts[def.type] || 0) + 1;
  }
  text(ctx, `${counts.attack || 0} attacks · ${counts.skill || 0} skills · ${counts.power || 0} powers`, W / 2, 102, { font: `700 16.5px ${SANS}`, color: '#bfeaf2' });
  drawDeckGrid(ctx, G, null, null);
  drawButton(ctx, 545, 646, 190, 48, 'CLOSE (ESC)', { size: 16 });
  hit(G, 545, 646, 190, 48, 'closeOverlay');
}

export function drawMapOverlay(ctx, G, t) {
  ctx.fillStyle = 'rgba(2,10,16,0.85)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 44, 900, 632, { fill: 'rgba(5,22,34,0.95)', r: 18 });
  text(ctx, 'THE DROWNED SPIRE', W / 2, 82, { font: `900 30px ${SERIF}`, color: '#ffe9b8' });
  drawMapNodes(ctx, G, { x: 280, y: 128, w: 720, h: 470 }, t, false);
  drawButton(ctx, 545, 616, 190, 46, 'CLOSE (ESC)', { size: 16 });
  hit(G, 545, 616, 190, 46, 'closeOverlay');
}

export function drawHelpOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(2,10,16,0.86)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 150, 52, 980, 616, { fill: 'rgba(5,22,34,0.96)', r: 18 });
  text(ctx, 'HOW TO PLAY LANTERNFALL', W / 2, 98, { font: `900 34px ${SERIF}`, color: '#ffe9b8' });
  const cols = [
    ['THE ROAD', [
      'Pick a glowing room on the map.',
      'Battles pay cards + gold. Elites pay relics.',
      'Rest to heal or upgrade. Shop to thin',
      'your deck. Every road ends at the boss',
      'on floor 15: the Drowned Bell.',
    ]],
    ['COMBAT', [
      'You have 3 Energy each turn. Click a card,',
      'then click a foe (or keys 1–9). Space ends',
      'your turn. The pill above each foe is its',
      'INTENT: exactly what it will do next.',
      'Block absorbs damage, then fades.',
    ]],
    ['STATUSES', [
      'Ember burns for its stacks each foe turn.',
      'Vulnerable: +50% damage taken.',
      'Weak: -25% damage dealt.',
      'Strength adds to every attack hit.',
      'Powers stay in play all combat.',
    ]],
  ];
  cols.forEach(([title, lines], i) => {
    const x = 215 + i * 320;
    text(ctx, title, x + 120, 152, { font: `900 20px ${SERIF}`, color: '#ffd166' });
    lines.forEach((line, j) => text(ctx, line, x, 192 + j * 27, { font: `600 15.5px ${SANS}`, color: '#eef6f2', align: 'left' }));
  });
  panel(ctx, 215, 360, 850, 196, { fill: 'rgba(10,36,52,0.9)', stroke: 'rgba(140,200,212,0.4)', r: 14 });
  text(ctx, 'PLANS THAT WIN', W / 2, 392, { font: `900 20px ${SERIF}`, color: '#8fd8e8' });
  const tips = [
    'Stack Ember with Kindle and Spark, double it with Stoke the Fire, then Detonate.',
    'Apply Vulnerable before multi-hit cards: every hit of Riptide lands half again as hard.',
    'Block is a weapon too: Aegis Slam deals damage equal to your Block.',
    'A thin deck draws its best cards more often — removing a starter can beat adding a rare.',
  ];
  tips.forEach((line, i) => text(ctx, line, W / 2, 430 + i * 30, { font: `600 16.5px ${SANS}`, color: '#eef6f2' }));
  text(ctx, 'Keys: 1–9 play card · Space end turn · D deck · M map · H help · N sound · Esc close', W / 2, 592, { font: `700 15.5px ${SANS}`, color: '#9db8bd' });
  drawButton(ctx, 545, 612, 190, 46, 'CLOSE (ESC)', { size: 16 });
  hit(G, 545, 612, 190, 46, 'closeOverlay');
}
