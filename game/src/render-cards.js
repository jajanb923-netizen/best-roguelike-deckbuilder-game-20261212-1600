// render-cards.js — cards, HUD, intent pills, piles, energy orb and the map rail.
// Legibility is the design goal: big card text, intents readable before the hit,
// and every pile and counter labelled in plain words.

import { cardSpec, cardName, cardText, RARITY_COLORS, TYPE_COLORS, RELIC_BY_ID, POTION_BY_ID } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_TYPES, nodePos, FLOORS } from './mapgen.js';
import { rr, text, panel, drawIcon, SERIF, SANS, W } from './render.js';

export const GROUND_Y = 478;
export const HERO_X = 215;

export function enemyPositions(count, boss = false) {
  if (boss) return [{ x: 855, y: GROUND_Y }];
  if (count <= 1) return [{ x: 830, y: GROUND_Y }];
  if (count === 2) return [{ x: 688, y: GROUND_Y }, { x: 968, y: GROUND_Y }];
  return [{ x: 600, y: GROUND_Y }, { x: 822, y: GROUND_Y }, { x: 1044, y: GROUND_Y }];
}

/** Hand layout: a gentle fan centred at x=610, cards 146x204. */
export function handLayout(count, hoverIndex = -1, selectedIndex = -1) {
  const spacing = count <= 5 ? 149 : count <= 7 ? 129 : 112;
  const startX = 605 - ((count - 1) * spacing) / 2;
  return Array.from({ length: count }, (_, i) => {
    const lift = i === selectedIndex ? 44 : i === hoverIndex ? 30 : 0;
    const scale = i === selectedIndex ? 1.1 : i === hoverIndex ? 1.07 : 1;
    return {
      cx: startX + i * spacing,
      cy: 612 - lift + Math.abs(i - (count - 1) / 2) * 5,
      w: 146 * scale, h: 204 * scale,
      angle: (i - (count - 1) / 2) * 0.045,
    };
  });
}

function artScene(ctx, art, x, y, w, h, hue) {
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, hue[0]); g.addColorStop(1, hue[1]);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // Radiant rays + sea line in every card window.
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + h * 0.62);
    const a = -Math.PI * 0.92 + i * 0.3;
    ctx.lineTo(x + w / 2 + Math.cos(a) * w, y + h * 0.62 + Math.sin(a) * w);
    ctx.lineTo(x + w / 2 + Math.cos(a + 0.13) * w, y + h * 0.62 + Math.sin(a + 0.13) * w);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 6) {
    const py = y + h - 9 + Math.sin(px * 0.22) * 3;
    if (px === 0) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py);
  }
  ctx.stroke();
  const cx = x + w / 2, cy = y + h * 0.52, s = Math.min(w, h) * 0.34;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const big = (name, color) => drawIcon(ctx, name, cx, cy, s, color);
  switch (art) {
    case 'slash': case 'arc': case 'lash': case 'riptide':
      ctx.strokeStyle = 'rgba(255,233,184,0.85)'; ctx.lineWidth = s * 0.17;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath(); ctx.arc(cx + s * 0.55, cy + s * 0.85, s * (1.35 + i * 0.4), -2.25, -1.35); ctx.stroke();
      }
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.72);
      ctx.fillStyle = '#f2f7f9';
      ctx.beginPath(); ctx.moveTo(-s * 0.2, s * 0.95); ctx.lineTo(s * 0.2, s * 0.95); ctx.lineTo(s * 0.07, -s * 1.05); ctx.lineTo(0, -s * 1.3); ctx.lineTo(-s * 0.07, -s * 1.05); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(20,34,42,0.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f0c674'; ctx.fillRect(-s * 0.62, s * 0.82, s * 1.24, s * 0.2);
      ctx.fillStyle = '#4a2f18'; ctx.fillRect(-s * 0.11, s * 1.02, s * 0.22, s * 0.42);
      ctx.restore();
      break;
    case 'shield': case 'ward': case 'brace': case 'aegis': case 'aegis2': case 'keel': case 'stance':
      big('shield', '#bfeaf2');
      ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, s * 1.18, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'spark': case 'flash': case 'storm': case 'burst': case 'cataclysm':
      big('charge', '#ffe066');
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * s * 1.05, cy + Math.sin(a) * s * 1.05);
        ctx.lineTo(cx + Math.cos(a) * s * 1.45, cy + Math.sin(a) * s * 1.45);
        ctx.stroke();
      }
      break;
    case 'flame': case 'kindle': case 'stoke': case 'wick': case 'phoenix':
      big('flame', '#ffb45c');
      drawIcon(ctx, 'flame', cx, cy + s * 0.34, s * 0.55, '#ff7a3c');
      break;
    case 'bell': case 'clapper':
      big('bell', '#f0c674');
      ctx.strokeStyle = 'rgba(255,233,184,0.8)'; ctx.lineWidth = 3;
      for (const r of [1.25, 1.55]) { ctx.beginPath(); ctx.arc(cx, cy, s * r, -0.7, 0.7); ctx.stroke(); }
      break;
    case 'wave': case 'undertow': case 'mirror': case 'oil':
      ctx.strokeStyle = '#bfeaf2'; ctx.lineWidth = s * 0.24;
      for (let row = 0; row < 3; row++) {
        ctx.beginPath();
        for (let px = -s * 1.5; px <= s * 1.5; px += 5) {
          const py = cy - s * 0.6 + row * s * 0.55 + Math.sin(px * 0.09 + row * 2) * s * 0.16;
          if (px === -s * 1.5) ctx.moveTo(cx + px, py); else ctx.lineTo(cx + px, py);
        }
        ctx.stroke();
      }
      break;
    case 'harpoon': case 'shiv': case 'executioner':
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.7);
      ctx.fillStyle = '#e8f2f5';
      ctx.beginPath(); ctx.moveTo(-s * 0.22, s); ctx.lineTo(s * 0.22, s); ctx.lineTo(0, -s * 1.25); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f0c674'; ctx.fillRect(-s * 0.55, s * 0.72, s * 1.1, s * 0.22);
      ctx.restore();
      break;
    case 'wind': case 'breath':
      ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = s * 0.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(cx - s * 0.4 + i * s * 0.35, cy - s * 0.5 + i * s * 0.5, s * 0.62, Math.PI * 0.9, Math.PI * 2.25);
        ctx.stroke();
      }
      break;
    case 'net':
      ctx.strokeStyle = 'rgba(230,245,240,0.9)'; ctx.lineWidth = 2.5;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(cx + i * s * 0.42, cy - s); ctx.lineTo(cx + i * s * 0.42, cy + s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - s * 1.3, cy + i * s * 0.34); ctx.lineTo(cx + s * 1.3, cy + i * s * 0.34); ctx.stroke();
      }
      break;
    case 'vial': case 'blood':
      big('flask', art === 'blood' ? '#ff8a7a' : '#ffd98a');
      break;
    case 'drum':
      ctx.beginPath(); ctx.ellipse(cx, cy, s * 1.05, s * 0.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#a83e2e'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.55, s * 1.05, s * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f2e2c4'; ctx.fill();
      ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = s * 0.16;
      ctx.beginPath(); ctx.moveTo(cx - s * 1.2, cy - s * 1.25); ctx.lineTo(cx - s * 0.3, cy - s * 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + s * 1.2, cy - s * 1.25); ctx.lineTo(cx + s * 0.3, cy - s * 0.55); ctx.stroke();
      break;
    case 'thorns':
      ctx.strokeStyle = '#7fd67f'; ctx.lineWidth = s * 0.2;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.95, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#b8e8b0';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * s * 0.95, cy + Math.sin(a) * s * 0.95);
        ctx.lineTo(cx + Math.cos(a) * s * 1.4, cy + Math.sin(a) * s * 1.4);
        ctx.lineTo(cx + Math.cos(a + 0.3) * s * 0.95, cy + Math.sin(a + 0.3) * s * 0.95);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'lantern2':
      drawIcon(ctx, 'lantern', cx - s * 0.62, cy, s * 0.85, '#ffd98a');
      drawIcon(ctx, 'lantern', cx + s * 0.62, cy, s * 0.85, '#ffe9b8');
      break;
    case 'stars':
      ctx.fillStyle = '#fff3b0';
      for (let i = 0; i < 9; i++) {
        const sx = cx + Math.cos(i * 2.4) * s * (0.5 + (i % 3) * 0.42);
        const sy = cy + Math.sin(i * 2.4) * s * (0.5 + (i % 3) * 0.42);
        ctx.beginPath();
        for (let p = 0; p < 10; p++) {
          const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
          const r = p % 2 ? s * 0.13 : s * 0.3;
          const px = sx + Math.cos(a) * r, py = sy + Math.sin(a) * r;
          if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'hourglass':
      big('hourglass', '#ffe9b8');
      break;
    default:
      big('flame', '#ffd98a');
      break;
  }
  ctx.restore();
}

const ART_HUES = {
  attack: ['#7a2e22', '#3d1710'], skill: ['#17596a', '#0a2e3d'], power: ['#4a2e6e', '#241636'],
};

/** One full card face, centred at (cx, cy). */
export function drawCard(ctx, card, cx, cy, w, h, { angle = 0, playableCard = true, selected = false, alpha = 1, energy = null } = {}) {
  const { def, cost } = cardSpec(card);
  const rarity = RARITY_COLORS[def.rarity];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = selected ? 'rgba(255,209,102,0.85)' : 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = selected ? 26 : 12;
  ctx.shadowOffsetY = 6;
  rr(ctx, -w / 2, -h / 2, w, h, 13);
  const frame = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  frame.addColorStop(0, '#20343e'); frame.addColorStop(0.5, '#12242e'); frame.addColorStop(1, '#0a1a24');
  ctx.fillStyle = frame;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = selected ? 4 : 3;
  ctx.strokeStyle = selected ? '#ffd166' : rarity;
  ctx.stroke();
  rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 10);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(240,198,116,0.4)';
  ctx.stroke();

  // Name.
  const name = cardName(card);
  let nameSize = w * 0.118;
  ctx.font = `700 ${nameSize}px ${SERIF}`;
  while (ctx.measureText(name).width > w - 44 && nameSize > 11) {
    nameSize -= 1;
    ctx.font = `700 ${nameSize}px ${SERIF}`;
  }
  text(ctx, name, 8, -h / 2 + 19, { font: `700 ${nameSize}px ${SERIF}`, color: card.up ? '#ffd166' : '#fff6e0' });

  // Art window.
  const artY = -h / 2 + 34;
  const artH = h * 0.36;
  artScene(ctx, def.art, -w / 2 + 11, artY, w - 22, artH, ART_HUES[def.type]);
  rr(ctx, -w / 2 + 11, artY, w - 22, artH, 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = rarity;
  ctx.stroke();

  // Type ribbon.
  const ribY = artY + artH + 11;
  rr(ctx, -w * 0.31, ribY - 10, w * 0.62, 20, 10);
  ctx.fillStyle = TYPE_COLORS[def.type];
  ctx.fill();
  text(ctx, def.type.toUpperCase(), 0, ribY + 1, { font: `800 ${Math.max(11, w * 0.082)}px ${SANS}`, color: '#ffffff' });
  // Rarity gem.
  ctx.save();
  ctx.translate(w / 2 - 17, ribY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = rarity;
  ctx.fillRect(-6, -6, 12, 12);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(-6, -6, 12, 12);
  ctx.restore();

  // Rules text.
  const textSize = Math.max(12, w * 0.092);
  ctx.font = `600 ${textSize}px ${SANS}`;
  const lines = [];
  for (const raw of cardText(card)) {
    let line = '';
    for (const word of raw.split(' ')) {
      if (line && ctx.measureText(`${line} ${word}`).width > w - 26) { lines.push(line); line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
  }
  let ly = ribY + 24;
  for (const line of lines.slice(0, 5)) {
    text(ctx, line, 0, ly, { font: `600 ${textSize}px ${SANS}`, color: '#eef6f2', shadow: false });
    ly += textSize * 1.18;
  }
  if (h >= 190 && lines.length <= 3) {
    text(ctx, def.flavor, 0, h / 2 - 15, { font: `italic 11px ${SERIF}`, color: 'rgba(207,227,232,0.72)', shadow: false });
  }

  // Cost orb.
  const orbX = -w / 2 + 4, orbY = -h / 2 + 4, orbR = Math.max(17, w * 0.145);
  const afford = energy == null || cost <= energy;
  const orbGrad = ctx.createRadialGradient(orbX - 6, orbY - 7, 3, orbX, orbY, orbR);
  orbGrad.addColorStop(0, afford ? '#ffe9b8' : '#c9a6a0');
  orbGrad.addColorStop(0.55, afford ? '#f0a83c' : '#8a5a52');
  orbGrad.addColorStop(1, afford ? '#b85c14' : '#5c3a34');
  ctx.beginPath(); ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fillStyle = orbGrad; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = '#3d2612'; ctx.stroke();
  text(ctx, `${cost}`, orbX, orbY + 1, { font: `900 ${orbR * 1.15}px ${SANS}`, color: '#2a1806', shadow: false });

  if (!playableCard) {
    rr(ctx, -w / 2, -h / 2, w, h, 13);
    ctx.fillStyle = 'rgba(6,14,20,0.52)';
    ctx.fill();
  }
  ctx.restore();
}

/** Enemy name, HP bar, status chips and the all-important intent pill. */
export function drawEnemyPlate(ctx, enemy, x, groundY, t) {
  const plateW = enemy.boss ? 316 : 224;
  const topY = 64;
  panel(ctx, x - plateW / 2, topY, plateW, 40, { fill: 'rgba(5,20,30,0.82)', stroke: enemy.boss ? 'rgba(255,107,92,0.8)' : 'rgba(240,198,116,0.45)', r: 11 });
  text(ctx, enemy.name, x, topY + 13, { font: `700 ${enemy.boss ? 19 : 16.5}px ${SERIF}`, color: enemy.boss ? '#ffb0a0' : '#fff6e0' });
  // HP bar.
  const barW = plateW - 24, barX = x - barW / 2, barY = topY + 24;
  rr(ctx, barX, barY, barW, 12, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fill();
  const frac = Math.max(0, enemy.hp / enemy.maxHp);
  if (frac > 0) {
    rr(ctx, barX + 1, barY + 1, Math.max(10, (barW - 2) * frac), 10, 5);
    const hg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    hg.addColorStop(0, '#c93a2e'); hg.addColorStop(1, '#ff7a5c');
    ctx.fillStyle = hg; ctx.fill();
  }
  text(ctx, `${Math.max(0, enemy.hp)} / ${enemy.maxHp}`, x, barY + 6.5, { font: `800 11.5px ${SANS}`, color: '#ffffff' });

  // Intent pill — what it will do next, big enough to plan around.
  const intent = enemy.intent;
  if (intent && !enemy.dead) {
    const label = intentLabel(intent);
    const pulse = label.danger ? 1 + Math.sin(t * 6) * 0.045 : 1;
    const pillW = Math.max(118, label.text.length * 12.5 + 52) * pulse;
    const pillY = topY + 48;
    ctx.save();
    ctx.shadowColor = label.danger ? 'rgba(255,80,50,0.8)' : 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = label.danger ? 18 : 8;
    rr(ctx, x - pillW / 2, pillY, pillW, 34, 17);
    ctx.fillStyle = label.danger ? '#8a2418' : '#17384a';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = label.danger ? '#ff8a5c' : '#f0c674';
    ctx.stroke();
    ctx.restore();
    drawIcon(ctx, label.icon, x - pillW / 2 + 24, pillY + 17, 11, label.danger ? '#ffd0c0' : '#ffe9b8');
    text(ctx, label.text, x + 13, pillY + 18, { font: `900 19px ${SANS}`, color: '#ffffff' });
  }

  // Status chips.
  const chips = [];
  if (enemy.block > 0) chips.push([`Block ${enemy.block}`, '#8fd8e8']);
  if (enemy.ember > 0) chips.push([`Ember ${enemy.ember}`, '#ff9a4c']);
  if (enemy.vuln > 0) chips.push([`Vuln ${enemy.vuln}`, '#e88fd0']);
  if (enemy.weak > 0) chips.push([`Weak ${enemy.weak}`, '#b8cdd2']);
  if (enemy.str > 0) chips.push([`Str +${enemy.str}`, '#ffd166']);
  let chipX = x - chips.reduce((sum, [label]) => sum + label.length * 8.4 + 26, 0) / 2;
  const chipY = topY + 90;
  for (const [label, color] of chips) {
    const cw = label.length * 8.4 + 20;
    rr(ctx, chipX, chipY, cw, 23, 11);
    ctx.fillStyle = 'rgba(5,20,30,0.85)'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = color; ctx.stroke();
    text(ctx, label, chipX + cw / 2, chipY + 12, { font: `800 13px ${SANS}`, color });
    chipX += cw + 6;
  }
}

/** Wren's combat plate: HP, block and statuses above her head. */
export function drawPlayerPlate(ctx, G) {
  const c = G.combat;
  const x = HERO_X, topY = 168;
  panel(ctx, x - 104, topY, 208, 40, { fill: 'rgba(5,20,30,0.82)', stroke: 'rgba(87,199,212,0.6)', r: 11 });
  text(ctx, 'WREN — LANTERN KEEPER', x, topY + 12, { font: `700 13.5px ${SERIF}`, color: '#bfeaf2' });
  const barW = 184, barX = x - barW / 2, barY = topY + 22;
  rr(ctx, barX, barY, barW, 13, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fill();
  const frac = Math.max(0, G.hp / G.maxHp);
  if (frac > 0) {
    rr(ctx, barX + 1, barY + 1, Math.max(10, (barW - 2) * frac), 11, 5);
    const hg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    hg.addColorStop(0, '#3fae5a'); hg.addColorStop(1, '#7fd67f');
    ctx.fillStyle = hg; ctx.fill();
  }
  text(ctx, `${G.hp} / ${G.maxHp} HP`, x, barY + 7, { font: `800 11.5px ${SANS}`, color: '#ffffff' });
  const chips = [];
  if (c.block > 0) chips.push([`Block ${c.block}`, '#8fd8e8']);
  if (c.str > 0) chips.push([`Str +${c.str}`, '#ffd166']);
  if (c.dex > 0) chips.push([`Dex +${c.dex}`, '#8fd8e8']);
  if (c.weak > 0) chips.push([`Weak ${c.weak}`, '#b8cdd2']);
  if (c.vuln > 0) chips.push([`Vuln ${c.vuln}`, '#e88fd0']);
  let chipX = x - chips.reduce((sum, [label]) => sum + label.length * 8.4 + 26, 0) / 2;
  for (const [label, color] of chips) {
    const cw = label.length * 8.4 + 20;
    rr(ctx, chipX, topY + 46, cw, 24, 12);
    ctx.fillStyle = 'rgba(5,20,30,0.88)'; ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.stroke();
    text(ctx, label, chipX + cw / 2, topY + 58.5, { font: `800 13.5px ${SANS}`, color });
    chipX += cw + 6;
  }
}

export function drawEnergyOrb(ctx, G, t) {
  const c = G.combat;
  const x = 88, y = 558, r = 47;
  const glow = ctx.createRadialGradient(x, y, 6, x, y, 92);
  glow.addColorStop(0, 'rgba(255,180,60,0.5)');
  glow.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 94, y - 94, 188, 188);
  const g = ctx.createRadialGradient(x - 14, y - 16, 6, x, y, r);
  g.addColorStop(0, '#ffe9b8'); g.addColorStop(0.5, '#f0a83c'); g.addColorStop(1, '#a64e0e');
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#3d2612'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,224,0.75)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, r - 7, t * 0.7, t * 0.7 + Math.PI * 1.35); ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, x, y - 4, { font: `900 34px ${SANS}`, color: '#2a1806', shadow: false });
  text(ctx, 'ENERGY', x, y + 22, { font: `900 12.5px ${SANS}`, color: '#4a2a08', shadow: false });
  // Pips for spent / available energy.
  for (let i = 0; i < Math.max(c.maxEnergy, c.energy); i++) {
    ctx.beginPath();
    ctx.arc(x - (Math.max(c.maxEnergy, c.energy) - 1) * 11 + i * 22, y + r + 14, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < c.energy ? '#ffd166' : 'rgba(120,90,60,0.45)';
    ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = '#3d2612'; ctx.stroke();
  }
}

export function drawPile(ctx, x, y, label, count, color, faceUpCard = null) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x - 37 + i * 3, y - 27 - i * 3, 74, 54, 8);
    ctx.fillStyle = i === 0 ? '#17384a' : '#0e2a3a';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = color; ctx.stroke();
  }
  if (faceUpCard) {
    drawIcon(ctx, 'flame', x, y - 6, 13, '#ffb45c');
  } else {
    drawIcon(ctx, 'bell', x, y - 6, 13, '#f0c674');
  }
  text(ctx, `${count}`, x + 30, y - 24, { font: `900 21px ${SANS}`, color: '#ffffff' });
  text(ctx, label, x, y + 40, { font: `900 13px ${SANS}`, color });
}

export function drawButton(ctx, x, y, w, h, label, { color = '#f0c674', fill = '#17384a', size = 19, disabled = false, pulse = false, t = 0 } = {}) {
  ctx.save();
  if (pulse && !disabled) {
    ctx.shadowColor = 'rgba(255,209,102,0.75)';
    ctx.shadowBlur = 14 + Math.sin(t * 5) * 6;
  }
  rr(ctx, x, y, w, h, 13);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, disabled ? '#26333c' : fill);
  g.addColorStop(1, disabled ? '#182228' : '#0c2434');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = disabled ? 'rgba(150,170,178,0.4)' : color;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, { font: `800 ${size}px ${SANS}`, color: disabled ? '#8aa0a8' : '#fff6e0' });
  ctx.restore();
}

/** The slim spire map rail on the combat screen: every room to the boss. */
export function drawMapRail(ctx, G, t) {
  const x = 1188, y = 62, w = 80, h = 436;
  panel(ctx, x, y, w, h, { fill: 'rgba(5,20,30,0.78)', stroke: 'rgba(240,198,116,0.5)', r: 13 });
  text(ctx, 'SPIRE', x + w / 2, y + 17, { font: `900 13px ${SANS}`, color: '#f0c674' });
  text(ctx, 'MAP', x + w / 2, y + 33, { font: `900 13px ${SANS}`, color: '#f0c674' });
  const rect = { x: x + 13, y: y + 82, w: w - 26, h: h - 134 };
  // Roads.
  ctx.strokeStyle = 'rgba(180,215,222,0.30)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 4]);
  for (const node of G.map.nodes) {
    const from = nodePos(node, rect);
    for (const edgeId of node.edges) {
      const to = nodePos(G.map.byId[edgeId], rect);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  for (const node of G.map.nodes) {
    const p = nodePos(node, rect);
    const meta = NODE_TYPES[node.type];
    const isCurrent = node.id === G.currentNodeId;
    const isBoss = node.type === 'boss';
    const r = isBoss ? 13 : 8.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited ? '#5c4a22' : '#102c3d';
    ctx.fill();
    ctx.lineWidth = isCurrent ? 3 : 1.8;
    ctx.strokeStyle = isCurrent ? '#ffd166' : meta.color;
    ctx.stroke();
    if (isCurrent) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 4 + Math.sin(t * 5) * 1.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    }
    drawIcon(ctx, meta.icon, p.x, p.y, isBoss ? 8 : 5, node.visited ? '#ffe9b8' : meta.color);
  }
  text(ctx, 'BOSS', x + w / 2, y + 52, { font: `900 11px ${SANS}`, color: '#ff8a7a' });
  text(ctx, `FLOOR`, x + w / 2, y + h - 30, { font: `900 11.5px ${SANS}`, color: '#9db8bd' });
  text(ctx, `${Math.min(G.floor + 1, FLOORS)} / ${FLOORS}`, x + w / 2, y + h - 13, { font: `900 14px ${SANS}`, color: '#fff6e0' });
}

/** Top bar: HP, gold, floor, deck, relics, potions. Registers no hits itself. */
export function drawTopBar(ctx, G, t) {
  panel(ctx, 10, 8, W - 20, 50, { fill: 'rgba(4,18,28,0.88)', stroke: 'rgba(240,198,116,0.45)', r: 13 });
  drawIcon(ctx, 'heart', 38, 33, 13, '#ff6b5c');
  const barX = 58, barW = 190;
  rr(ctx, barX, 22, barW, 22, 11);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
  const frac = Math.max(0, G.hp / G.maxHp);
  if (frac > 0) {
    rr(ctx, barX + 2, 24, Math.max(14, (barW - 4) * frac), 18, 9);
    const hg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    hg.addColorStop(0, frac < 0.3 ? '#c93a2e' : '#3fae5a');
    hg.addColorStop(1, frac < 0.3 ? '#ff7a5c' : '#7fd67f');
    ctx.fillStyle = hg; ctx.fill();
  }
  text(ctx, `${G.hp} / ${G.maxHp}`, barX + barW / 2, 34, { font: `900 16px ${SANS}`, color: '#ffffff' });
  drawIcon(ctx, 'coin', 278, 33, 12, '#ffd166');
  text(ctx, `${G.gold}`, 312, 34, { font: `900 19px ${SANS}`, color: '#ffe9b8', align: 'left' });
  text(ctx, `FLOOR ${Math.min(G.floor + 1, FLOORS)}/${FLOORS}`, 392, 34, { font: `800 15px ${SANS}`, color: '#bfeaf2', align: 'left' });
  // Deck button face (hit registered by caller at same rect).
  rr(ctx, 512, 15, 104, 36, 10);
  ctx.fillStyle = '#17384a'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(240,198,116,0.7)'; ctx.stroke();
  drawIcon(ctx, 'bell', 534, 33, 10, '#f0c674');
  text(ctx, `DECK ${G.deck.length}`, 578, 34, { font: `900 15px ${SANS}`, color: '#fff6e0' });
  // Relics.
  let rx = 640;
  for (const relicId of G.relics.slice(0, 9)) {
    const relic = RELIC_BY_ID[relicId];
    ctx.beginPath(); ctx.arc(rx + 17, 33, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#2a2114'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#f0c674'; ctx.stroke();
    const relicIcons = { coat: 'shield', plate: 'shield', purse: 'coin', down: 'feather', glass: 'hourglass', clapper: 'bell', lantern: 'lantern', key: 'key', pearl: 'pearl', feather: 'feather', flame: 'flame', hourglass: 'hourglass' };
    drawIcon(ctx, relicIcons[relic.icon] || 'flame', rx + 17, 33, 10, '#ffe9b8');
    rx += 40;
  }
  if (G.hoverRelic) {
    const relic = RELIC_BY_ID[G.hoverRelic];
    const label = `${relic.name} — ${relic.text}`;
    ctx.font = `700 15px ${SANS}`;
    const tw = ctx.measureText(label).width + 30;
    panel(ctx, Math.min(640, W - tw - 16), 64, tw, 36, { fill: 'rgba(5,20,30,0.95)', r: 10 });
    text(ctx, label, Math.min(640, W - tw - 16) + tw / 2, 83, { font: `700 15px ${SANS}`, color: '#fff6e0' });
  }
  // Potions.
  let px = 1046;
  for (let i = 0; i < 3; i++) {
    const potionId = G.potions[i];
    rr(ctx, px, 14, 38, 38, 10);
    ctx.fillStyle = potionId ? '#17384a' : 'rgba(20,36,46,0.6)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = potionId ? POTION_BY_ID[potionId].color : 'rgba(150,170,178,0.35)';
    ctx.stroke();
    if (potionId) drawIcon(ctx, 'flask', px + 19, 33, 12, POTION_BY_ID[potionId].color);
    px += 46;
  }
  text(ctx, G.muted ? 'MUTED (N)' : 'SOUND (N)', 1218, 34, { font: `800 12.5px ${SANS}`, color: '#9db8bd' });
}

/** Floating damage numbers, particles, banners and played-card ghosts. */
export function drawFx(ctx, G) {
  for (const item of G.fx) {
    const age = G.now - item.born;
    const frac = Math.max(0, 1 - age / item.life);
    if (item.kind === 'text') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, frac * 1.6);
      text(ctx, item.text, item.x, item.y - age * 62, {
        font: `900 ${item.size}px ${SANS}`, color: item.color,
      });
      ctx.restore();
    } else if (item.kind === 'particle') {
      const px = item.x + item.vx * age;
      const py = item.y + item.vy * age + 320 * age * age;
      ctx.save();
      ctx.globalAlpha = frac;
      ctx.beginPath(); ctx.arc(px, py, item.r * frac + 0.6, 0, Math.PI * 2);
      ctx.fillStyle = item.color; ctx.fill();
      ctx.restore();
    } else if (item.kind === 'banner') {
      const scaleIn = Math.min(1, age * 5);
      ctx.save();
      ctx.globalAlpha = Math.min(1, frac * 2);
      ctx.translate(W / 2, 128);
      ctx.scale(0.8 + scaleIn * 0.2, 0.8 + scaleIn * 0.2);
      ctx.font = `900 44px ${SERIF}`;
      const tw = ctx.measureText(item.text).width + 64;
      panel(ctx, -tw / 2, -34, tw, 68, { fill: 'rgba(5,20,30,0.82)', stroke: item.color, r: 16, lw: 3 });
      text(ctx, item.text, 0, 2, { font: `900 44px ${SERIF}`, color: item.color });
      ctx.restore();
    } else if (item.kind === 'cardGhost') {
      drawCard(ctx, item.card, item.x, item.y - age * 90, 150, 210, { alpha: frac * 0.95, angle: -0.06 });
    }
  }
}

export function drawCombatLog(ctx, G) {
  if (!G.log.length) return;
  panel(ctx, 14, 66, 318, 22 + G.log.slice(0, 3).length * 20, { fill: 'rgba(4,18,28,0.66)', stroke: 'rgba(140,200,212,0.28)', r: 11 });
  G.log.slice(0, 3).forEach((line, i) => {
    text(ctx, line, 27, 83 + i * 20, { font: `600 13.5px ${SANS}`, color: i === 0 ? '#fff6e0' : 'rgba(207,227,232,0.75)', align: 'left' });
  });
}
