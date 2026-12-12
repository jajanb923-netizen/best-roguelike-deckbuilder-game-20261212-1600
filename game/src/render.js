// render.js — painting the drowned spire: background, Wren the lantern-keeper,
// and every foe. All art is drawn in code; there are no image files to load.

export const W = 1280;
export const H = 720;
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function text(ctx, str, x, y, { font = `700 20px ${SANS}`, color = '#fff', align = 'center', shadow = true, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function panel(ctx, x, y, w, h, { fill = 'rgba(6,26,38,0.88)', stroke = 'rgba(240,198,116,0.55)', r = 14, lw = 2 } = {}) {
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.restore();
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

/** The spire interior: drowned bell silhouette, arched windows, tide floor, embers. */
export function drawBackground(ctx, t, mood = 'combat') {
  ctx.fillStyle = gradient(ctx, 0, 0, 0, H, [[0, '#0a2e42'], [0.45, '#072636'], [0.78, '#051a28'], [1, '#03121d']]);
  ctx.fillRect(0, 0, W, H);

  // Moonlit arched windows.
  for (let i = 0; i < 5; i++) {
    const x = 150 + i * 245;
    const glow = ctx.createRadialGradient(x, 190, 10, x, 190, 190);
    glow.addColorStop(0, 'rgba(140,220,230,0.20)');
    glow.addColorStop(1, 'rgba(140,220,230,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 190, 0, 380, 420);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 52, 330);
    ctx.lineTo(x - 52, 150);
    ctx.quadraticCurveTo(x, 62, x + 52, 150);
    ctx.lineTo(x + 52, 330);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, x, 70, x, 330, [[0, 'rgba(168,226,235,0.34)'], [1, 'rgba(70,150,175,0.10)']]);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,34,48,0.9)';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 84); ctx.lineTo(x, 330);
    ctx.moveTo(x - 52, 205); ctx.lineTo(x + 52, 205);
    ctx.stroke();
    ctx.restore();
  }

  // The great drowned bell, silhouetted centre-back, swaying almost imperceptibly.
  ctx.save();
  ctx.translate(640, 66);
  ctx.rotate(Math.sin(t * 0.35) * 0.012);
  ctx.strokeStyle = 'rgba(4,18,28,0.95)';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, 6); ctx.stroke();
  const bellGrad = gradient(ctx, -120, 0, 120, 230, [[0, 'rgba(16,52,70,0.92)'], [0.5, 'rgba(9,34,50,0.95)'], [1, 'rgba(5,22,34,0.97)']]);
  ctx.beginPath();
  ctx.moveTo(-34, 8);
  ctx.quadraticCurveTo(-38, 44, -66, 92);
  ctx.quadraticCurveTo(-102, 156, -128, 196);
  ctx.lineTo(128, 196);
  ctx.quadraticCurveTo(102, 156, 66, 92);
  ctx.quadraticCurveTo(38, 44, 34, 8);
  ctx.closePath();
  ctx.fillStyle = bellGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(240,198,116,0.28)';
  ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 196, 128, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(3,14,22,0.95)'; ctx.fill();
  ctx.strokeStyle = 'rgba(240,198,116,0.35)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 214, 17, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(8,30,44,0.95)'; ctx.fill();
  // Carved wave band.
  ctx.strokeStyle = 'rgba(140,220,230,0.30)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = -104; x <= 104; x += 8) {
    const y = 158 + Math.sin(x * 0.09 + t * 0.6) * 5;
    if (x === -104) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // Side pillars with hanging lanterns.
  for (const px of [36, W - 36]) {
    ctx.fillStyle = gradient(ctx, px - 30, 0, px + 30, 0, [[0, '#041824'], [0.5, '#0d3349'], [1, '#041824']]);
    ctx.fillRect(px - 30, 0, 60, H);
    ctx.fillStyle = 'rgba(240,198,116,0.16)';
    ctx.fillRect(px - 30, 96, 60, 5);
    ctx.fillRect(px - 30, 430, 60, 5);
    const sway = Math.sin(t * 0.9 + px) * 5;
    const lx = px + (px < W / 2 ? 44 : -44) + sway;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, 60); ctx.lineTo(lx, 138); ctx.stroke();
    const lampGlow = ctx.createRadialGradient(lx, 162, 4, lx, 162, 86);
    lampGlow.addColorStop(0, 'rgba(255,190,90,0.55)');
    lampGlow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(lx - 90, 72, 180, 180);
    rr(ctx, lx - 15, 140, 30, 44, 7);
    ctx.fillStyle = '#2a1c0e'; ctx.fill();
    ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(lx, 162, 8, 13 + Math.sin(t * 7 + px) * 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd98a'; ctx.fill();
  }

  // Flooded stone floor with rippling reflections.
  ctx.fillStyle = gradient(ctx, 0, 468, 0, H, [[0, '#0b3247'], [0.25, '#072636'], [1, '#03121d']]);
  ctx.fillRect(0, 468, W, H - 468);
  ctx.strokeStyle = 'rgba(140,220,230,0.20)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const y = 484 + i * 27;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const yy = y + Math.sin(x * 0.018 + t * 1.4 + i * 1.7) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.5 - i * 0.04;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Rune circle where the keeper stands.
  ctx.save();
  ctx.translate(215, 492);
  ctx.scale(1, 0.30);
  ctx.strokeStyle = `rgba(240,198,116,${0.35 + Math.sin(t * 2) * 0.1})`;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.12;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 88, Math.sin(a) * 88);
    ctx.lineTo(Math.cos(a) * 100, Math.sin(a) * 100);
    ctx.stroke();
  }
  ctx.restore();

  // Drifting ember motes.
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = ((seed * 7.3) % W + Math.sin(t * 0.4 + seed) * 22 + W) % W;
    const y = H - (((seed * 3.1) + t * (9 + (i % 5) * 3)) % (H - 60)) - 30;
    const r = 1.2 + (i % 3);
    ctx.globalAlpha = 0.28 + 0.3 * Math.abs(Math.sin(t * 1.6 + seed));
    ctx.fillStyle = i % 4 === 0 ? '#8fd8e8' : '#ffb45c';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (mood === 'title') {
    const v = ctx.createRadialGradient(640, 340, 200, 640, 360, 820);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }
}

function shadowEllipse(ctx, x, y, rx) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.20, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fill();
  ctx.restore();
}

/** Wren, keeper of the last lantern: teal cloak, gold trim, staff and flame. */
export function drawHero(ctx, x, groundY, t, { hurt = 0, block = 0, scale = 1.16 } = {}) {
  const bob = Math.sin(t * 2.1) * 3;
  const y = groundY + bob;
  shadowEllipse(ctx, x, groundY + 8, 74);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (hurt > 0) ctx.translate(-hurt * 9, 0);
  // Cloak.
  const cloak = gradient(ctx, -58, -218, 62, 0, [[0, '#2a8a9a'], [0.55, '#1a6577'], [1, '#0e4256']]);
  ctx.beginPath();
  ctx.moveTo(-14, -206);
  ctx.quadraticCurveTo(-66, -150, -58, -18);
  ctx.quadraticCurveTo(-30, -2, -8, -14);
  ctx.quadraticCurveTo(6, -2, 22, -14);
  ctx.quadraticCurveTo(44, -2, 56, -20);
  ctx.quadraticCurveTo(60, -140, 22, -202);
  ctx.quadraticCurveTo(4, -220, -14, -206);
  ctx.closePath();
  ctx.fillStyle = cloak;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(3,16,24,0.85)';
  ctx.stroke();
  // Gold trim + belt + satchel.
  ctx.strokeStyle = '#f0c674';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-46, -34); ctx.quadraticCurveTo(0, -16, 48, -36);
  ctx.stroke();
  ctx.fillStyle = '#5a3a1c';
  ctx.fillRect(-30, -104, 62, 13);
  ctx.fillStyle = '#f0c674';
  ctx.fillRect(-4, -104, 14, 13);
  rr(ctx, -56, -96, 30, 36, 6);
  ctx.fillStyle = '#7a4d24'; ctx.fill();
  ctx.strokeStyle = '#3d2612'; ctx.lineWidth = 2; ctx.stroke();
  // Scarf.
  ctx.beginPath();
  ctx.moveTo(-24, -188);
  ctx.quadraticCurveTo(2, -172, 30, -188);
  ctx.quadraticCurveTo(34, -168, 12, -160);
  ctx.quadraticCurveTo(-16, -162, -24, -188);
  ctx.closePath();
  ctx.fillStyle = '#c94f3d'; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20, -176);
  ctx.quadraticCurveTo(-58, -150 + Math.sin(t * 3) * 6, -66, -108 + Math.sin(t * 3.4) * 8);
  ctx.quadraticCurveTo(-40, -122, -14, -158);
  ctx.closePath();
  ctx.fillStyle = '#a83e2e'; ctx.fill();
  // Hood and face.
  ctx.beginPath();
  ctx.arc(2, -202, 34, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(34, -168, 18, -160);
  ctx.quadraticCurveTo(0, -150, -18, -160);
  ctx.quadraticCurveTo(-34, -172, -30, -202);
  ctx.closePath();
  ctx.fillStyle = '#17596a'; ctx.fill();
  ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(3, -190, 19, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c79b'; ctx.fill();
  ctx.fillStyle = '#22303a';
  ctx.beginPath(); ctx.arc(-4, -192, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(11, -192, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(3, -180, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(240,150,110,0.55)';
  ctx.beginPath(); ctx.ellipse(-11, -182, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(17, -182, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  // Staff arm + lantern staff.
  ctx.strokeStyle = '#14505f';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(26, -150); ctx.quadraticCurveTo(58, -128, 66, -102); ctx.stroke();
  ctx.strokeStyle = '#f2c79b';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(62, -108); ctx.lineTo(68, -96); ctx.stroke();
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(68, -252); ctx.lineTo(62, -6); ctx.stroke();
  ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(68, -252); ctx.quadraticCurveTo(96, -246, 98, -220); ctx.stroke();
  const lx = 98, ly = -196;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 96);
  glow.addColorStop(0, 'rgba(255,196,96,0.65)');
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 100, ly - 100, 200, 200);
  rr(ctx, lx - 19, ly - 27, 38, 54, 9);
  ctx.fillStyle = '#2a1c0e'; ctx.fill();
  ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(lx, ly + 2, 10, 17 + Math.sin(t * 8) * 2.5, Math.sin(t * 5) * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd98a'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(lx, ly + 7, 5, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ff8a3c'; ctx.fill();
  ctx.restore();
  if (block > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(143,216,232,${0.55 + Math.sin(t * 3) * 0.15})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 6, groundY - 118 + bob, 96, -Math.PI * 0.72, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }
}

function eye(ctx, x, y, r, color = '#ffd166') {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#10181f'; ctx.fill();
}

/** One foe, drawn by kind. (x, groundY) is its feet; scale sizes the body. */
export function drawEnemy(ctx, enemy, x, groundY, t) {
  const s = enemy.scale;
  const bob = Math.sin(t * 2 + (enemy.uid % 17)) * 4 * s;
  const lunge = (enemy.lunge || 0) * -34;
  shadowEllipse(ctx, x + lunge, groundY + 8, 72 * s);
  ctx.save();
  ctx.translate(x + lunge, groundY + bob);
  ctx.scale(s, s);
  const outline = 'rgba(3,14,20,0.9)';
  ctx.lineJoin = 'round';

  if (enemy.art === 'moth') {
    const flap = Math.sin(t * 9 + enemy.uid) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1); ctx.rotate(-flap * 0.4);
      ctx.beginPath();
      ctx.moveTo(8, -128);
      ctx.quadraticCurveTo(96, -196, 112, -128);
      ctx.quadraticCurveTo(84, -84, 16, -96);
      ctx.closePath();
      ctx.fillStyle = gradient(ctx, 0, -190, 110, -90, [[0, '#7b5ea6'], [1, '#3d2b5c']]);
      ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
      ctx.beginPath(); ctx.arc(72, -140, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#e8d8ff'; ctx.fill();
      ctx.beginPath(); ctx.arc(72, -140, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#241636'; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, -92); ctx.quadraticCurveTo(72, -66, 62, -24); ctx.quadraticCurveTo(30, -34, 10, -58);
      ctx.closePath(); ctx.fillStyle = '#5a4480'; ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(0, -104, 27, 56, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2e2145'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
    ctx.strokeStyle = '#c9a6e8'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, -128 + i * 22, 20 - i * 2, 0.2, Math.PI - 0.2); ctx.stroke(); }
    eye(ctx, -11, -146, 6, '#ff9ad5'); eye(ctx, 11, -146, 6, '#ff9ad5');
    ctx.strokeStyle = '#c9a6e8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, -158); ctx.quadraticCurveTo(-34, -192, -46, -186); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -158); ctx.quadraticCurveTo(34, -192, 46, -186); ctx.stroke();
  } else if (enemy.art === 'brute' || enemy.art === 'golem') {
    const rock = enemy.art === 'golem' ? '#6b5a43' : '#4d6a63';
    const rockDark = enemy.art === 'golem' ? '#453826' : '#2e4741';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 44, -128);
      ctx.quadraticCurveTo(side * 92, -104, side * 86, -34);
      ctx.lineTo(side * 56, -26);
      ctx.quadraticCurveTo(side * 52, -84, side * 34, -108);
      ctx.closePath(); ctx.fillStyle = rockDark; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
      ctx.beginPath(); ctx.arc(side * 74, -24, 21, 0, Math.PI * 2);
      ctx.fillStyle = rock; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-52, -8); ctx.lineTo(-60, -122); ctx.quadraticCurveTo(-30, -168, 0, -170);
    ctx.quadraticCurveTo(34, -168, 60, -120); ctx.lineTo(52, -8);
    ctx.quadraticCurveTo(0, 6, -52, -8);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, -60, -170, 60, 0, [[0, rock], [1, rockDark]]);
    ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = outline; ctx.stroke();
    // Barnacles / rivets and cracks.
    for (let i = 0; i < 12; i++) {
      const bx = -44 + ((i * 37) % 88), by = -146 + ((i * 53) % 118);
      ctx.beginPath(); ctx.arc(bx, by, 5 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fillStyle = enemy.art === 'golem' ? '#c9a86a' : '#cfe0d8'; ctx.fill();
      ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
    }
    if (enemy.art === 'golem') {
      ctx.beginPath();
      ctx.moveTo(-30, -168); ctx.quadraticCurveTo(0, -206, 30, -168);
      ctx.lineTo(40, -140); ctx.lineTo(-40, -140); ctx.closePath();
      ctx.fillStyle = '#8a734e'; ctx.fill(); ctx.strokeStyle = outline; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -132, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#3a2c1c'; ctx.fill();
    }
    eye(ctx, -18, -132, 7, '#ffb45c'); eye(ctx, 18, -132, 7, '#ffb45c');
    ctx.strokeStyle = '#10181f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-20, -92); ctx.lineTo(20, -92); ctx.stroke();
    ctx.fillStyle = '#e8e2d0';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 9 - 4, -92); ctx.lineTo(i * 9 + 4, -92); ctx.lineTo(i * 9, -80); ctx.closePath(); ctx.fill(); }
  } else if (enemy.art === 'eel') {
    ctx.lineCap = 'round';
    for (let seg = 5; seg >= 0; seg--) {
      const sx = Math.sin(t * 3.2 - seg * 0.9) * 16 - seg * 4;
      const sy = -26 - seg * 27;
      ctx.beginPath(); ctx.ellipse(sx, sy, 30 - seg * 2.4, 24 - seg * 1.6, Math.sin(t * 3 - seg) * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = gradient(ctx, sx - 30, sy, sx + 30, sy, [[0, 'rgba(120,220,225,0.92)'], [1, 'rgba(40,130,155,0.92)']]);
      ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = outline; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sx - 8, sy - 6, 8, 5, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
    }
    const hx = Math.sin(t * 3.2 - 5.4) * 16 - 20, hy = -188;
    ctx.beginPath();
    ctx.moveTo(hx - 30, hy + 6); ctx.quadraticCurveTo(hx - 44, hy - 22, hx - 8, hy - 30);
    ctx.quadraticCurveTo(hx + 30, hy - 26, hx + 34, hy + 2);
    ctx.quadraticCurveTo(hx + 8, hy + 18, hx - 30, hy + 6);
    ctx.closePath(); ctx.fillStyle = '#57b8c7'; ctx.fill(); ctx.strokeStyle = outline; ctx.stroke();
    eye(ctx, hx - 8, hy - 12, 6, '#fff3b0');
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(hx - 24 + i * 12, hy + 8); ctx.lineTo(hx - 18 + i * 12, hy + 8); ctx.lineTo(hx - 21 + i * 12, hy + 20); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = '#bff0f2'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx + 18, hy - 26); ctx.quadraticCurveTo(hx + 44, hy - 52, hx + 56, hy - 40); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + 58, hy - 38, 6, 0, Math.PI * 2); ctx.fillStyle = '#ffd98a'; ctx.fill();
  } else if (enemy.art === 'acolyte' || enemy.art === 'wraith' || enemy.art === 'herald') {
    const robe = enemy.art === 'herald' ? '#5c3a6e' : enemy.art === 'wraith' ? '#3a4a6e' : '#2e5c50';
    const trim = enemy.art === 'herald' ? '#ffd166' : '#8fd8e8';
    ctx.globalAlpha = enemy.art === 'wraith' ? 0.92 : 1;
    ctx.beginPath();
    ctx.moveTo(-16, -188);
    ctx.quadraticCurveTo(-58, -140, -50, -30);
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(-38 + i * 19, -8 - (i % 2) * 16, -28 + i * 19, -26);
    ctx.quadraticCurveTo(56, -130, 18, -186);
    ctx.quadraticCurveTo(0, -200, -16, -188);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, -55, -190, 55, 0, [[0, robe], [1, '#101c26']]);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
    ctx.strokeStyle = trim; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-34, -52); ctx.quadraticCurveTo(0, -38, 36, -54); ctx.stroke();
    // Hood void + glowing eyes.
    ctx.beginPath(); ctx.ellipse(0, -168, 27, 32, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#0a141e'; ctx.fill();
    ctx.strokeStyle = trim; ctx.lineWidth = 3; ctx.stroke();
    eye(ctx, -10, -170, 5, enemy.art === 'herald' ? '#ffd166' : '#8ff2ff');
    eye(ctx, 10, -170, 5, enemy.art === 'herald' ? '#ffd166' : '#8ff2ff');
    if (enemy.art === 'herald') {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(side * 20, -192); ctx.quadraticCurveTo(side * 52, -224, side * 66, -206); ctx.stroke();
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3a2c4e'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(34, -132); ctx.quadraticCurveTo(72, -116, 80, -84); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(80, -84); ctx.lineTo(104, -142); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(104, -142); ctx.lineTo(92, -116); ctx.lineTo(110, -118); ctx.closePath();
      ctx.fillStyle = '#ffe9b8'; ctx.fill();
    } else {
      // Raised ritual arms with orbs.
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.strokeStyle = robe; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(side * 30, -132); ctx.quadraticCurveTo(side * 68, -146, side * 76, -182); ctx.stroke();
        const og = ctx.createRadialGradient(side * 78, -196, 2, side * 78, -196, 30);
        og.addColorStop(0, 'rgba(143,242,255,0.9)');
        og.addColorStop(1, 'rgba(143,242,255,0)');
        ctx.fillStyle = og; ctx.fillRect(side * 78 - 32, -228, 64, 64);
        ctx.beginPath(); ctx.arc(side * 78, -196, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#c9fbff'; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  } else if (enemy.art === 'crab') {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8a3b2e'; ctx.lineWidth = 9;
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * (38 + i * 8), -44 + i * 8);
      ctx.quadraticCurveTo(side * (86 + i * 10), -58 + i * 14, side * (98 + i * 8), -8);
      ctx.stroke();
    }
    for (const side of [-1, 1]) {
      const cx = side * 82, cy = -118 + Math.sin(t * 4 + side) * 5;
      ctx.beginPath(); ctx.ellipse(cx, cy, 30, 24, side * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#c9543a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + side * 16, cy - 16);
      ctx.quadraticCurveTo(cx + side * 48, cy - 40, cx + side * 52, cy - 8);
      ctx.quadraticCurveTo(cx + side * 30, cy - 2, cx + side * 14, cy + 2);
      ctx.closePath(); ctx.fillStyle = '#e06a4a'; ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, -74, 72, 52, 0, 0, Math.PI * 2);
    ctx.fillStyle = gradient(ctx, -72, -126, 72, -22, [[0, '#d96a4a'], [1, '#8a3b2e']]);
    ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = outline; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,20,14,0.55)'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 24, -78, 20, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#8a3b2e'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(side * 16, -118); ctx.lineTo(side * 20, -146); ctx.stroke();
      eye(ctx, side * 21, -152, 8, '#fff3b0');
    }
    // Coral reef on its back.
    ctx.strokeStyle = '#ff9a8a'; ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      const bx = -36 + i * 18;
      ctx.beginPath(); ctx.moveTo(bx, -118); ctx.quadraticCurveTo(bx + 6, -146, bx + (i % 2 ? 14 : -10), -158 - (i % 3) * 8); ctx.stroke();
    }
  } else if (enemy.art === 'jelly') {
    const pulse = 1 + Math.sin(t * 3.4 + enemy.uid) * 0.05;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const tx = -42 + i * 14;
      ctx.strokeStyle = i % 2 ? 'rgba(255,170,200,0.85)' : 'rgba(150,220,235,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(tx, -96);
      ctx.bezierCurveTo(tx + Math.sin(t * 4 + i) * 14, -62, tx - Math.sin(t * 4 + i) * 14, -34, tx + Math.sin(t * 5 + i * 2) * 10, -4);
      ctx.stroke();
    }
    ctx.save(); ctx.scale(pulse, 2 - pulse);
    ctx.beginPath();
    ctx.arc(0, -96, 58, Math.PI, 0);
    ctx.quadraticCurveTo(40, -78, 20, -90);
    ctx.quadraticCurveTo(0, -76, -20, -90);
    ctx.quadraticCurveTo(-40, -78, -58, -96);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, -58, -154, 58, -80, [[0, 'rgba(190,240,248,0.95)'], [0.6, 'rgba(110,190,215,0.9)'], [1, 'rgba(70,140,180,0.9)']]);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
    ctx.restore();
    const core = ctx.createRadialGradient(0, -116, 2, 0, -116, 40);
    core.addColorStop(0, 'rgba(255,217,138,0.95)');
    core.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = core; ctx.fillRect(-42, -158, 84, 84);
    ctx.beginPath(); ctx.ellipse(0, -116, 13, 18, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd98a'; ctx.fill();
    eye(ctx, -22, -122, 5, '#22303a'); eye(ctx, 22, -122, 5, '#22303a');
  } else if (enemy.art === 'knight') {
    // Tattered cape.
    ctx.beginPath();
    ctx.moveTo(-30, -178);
    ctx.quadraticCurveTo(-84, -120, -72, -16);
    ctx.quadraticCurveTo(-44, -34, -30, -14);
    ctx.quadraticCurveTo(-38, -110, -18, -160);
    ctx.closePath(); ctx.fillStyle = '#274b5c'; ctx.fill();
    // Legs and torso plate.
    ctx.fillStyle = '#5c6e78';
    ctx.fillRect(-30, -62, 22, 58); ctx.fillRect(10, -62, 22, 58);
    ctx.fillStyle = '#3d4c55';
    ctx.fillRect(-34, -10, 30, 10); ctx.fillRect(8, -10, 30, 10);
    ctx.beginPath();
    ctx.moveTo(-42, -168); ctx.lineTo(42, -168); ctx.lineTo(34, -58); ctx.lineTo(-34, -58); ctx.closePath();
    ctx.fillStyle = gradient(ctx, -42, -168, 42, -58, [[0, '#aebfc7'], [0.5, '#71858f'], [1, '#46565f']]);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
    ctx.strokeStyle = 'rgba(20,34,42,0.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -168); ctx.lineTo(0, -58); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -128); ctx.lineTo(40, -128); ctx.stroke();
    // Salt crust + wave sigil.
    ctx.fillStyle = 'rgba(240,248,248,0.8)';
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(-32 + (i * 19) % 66, -160 + (i * 29) % 92, 4 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#57c7d4'; ctx.lineWidth = 4;
    ctx.beginPath();
    for (let px = -20; px <= 20; px += 4) {
      const py = -104 + Math.sin(px * 0.3) * 5;
      if (px === -20) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    // Helm with plume and visor glow.
    ctx.beginPath();
    ctx.moveTo(-30, -168); ctx.quadraticCurveTo(-32, -222, 0, -228);
    ctx.quadraticCurveTo(32, -222, 30, -168); ctx.closePath();
    ctx.fillStyle = gradient(ctx, -30, -228, 30, -168, [[0, '#c3d2da'], [1, '#5c6e78']]);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -228); ctx.quadraticCurveTo(38, -248, 58, -228); ctx.quadraticCurveTo(30, -222, 4, -216);
    ctx.closePath(); ctx.fillStyle = '#c94f3d'; ctx.fill();
    ctx.fillStyle = '#10181f';
    rr(ctx, -22, -202, 44, 10, 5); ctx.fill();
    ctx.fillStyle = '#8ff2ff';
    ctx.fillRect(-16, -199, 9, 4); ctx.fillRect(7, -199, 9, 4);
    ctx.strokeStyle = 'rgba(20,34,42,0.7)'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 12, -186); ctx.lineTo(i * 12, -172); ctx.stroke(); }
    // Shield arm and greatsword.
    ctx.beginPath();
    ctx.moveTo(-46, -160); ctx.lineTo(-84, -148); ctx.lineTo(-80, -76);
    ctx.quadraticCurveTo(-62, -58, -46, -76); ctx.closePath();
    ctx.fillStyle = gradient(ctx, -84, -160, -44, -60, [[0, '#2e7f8f'], [1, '#174a57']]);
    ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
    ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(-64, -116, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#f0c674'; ctx.fill();
    ctx.save();
    ctx.translate(52, -128); ctx.rotate(0.5 + Math.sin(t * 2) * 0.05);
    ctx.fillStyle = '#d7e4ea';
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(3, -118); ctx.lineTo(0, -132); ctx.lineTo(-3, -118); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f0c674'; ctx.fillRect(-20, -4, 40, 8);
    ctx.fillStyle = '#4a2f18'; ctx.fillRect(-4, 4, 8, 26);
    ctx.restore();
  } else if (enemy.art === 'mimic') {
    // A treasure vault with teeth.
    ctx.beginPath();
    ctx.moveTo(-78, -6); ctx.lineTo(-78, -92); ctx.lineTo(78, -92); ctx.lineTo(78, -6); ctx.closePath();
    ctx.fillStyle = gradient(ctx, -78, -92, 78, 0, [[0, '#7a4d24'], [1, '#4a2c12']]);
    ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = outline; ctx.stroke();
    ctx.save();
    ctx.translate(0, -92); ctx.rotate(-0.42 + Math.sin(t * 2.6) * 0.06);
    ctx.beginPath();
    ctx.moveTo(-78, 0); ctx.quadraticCurveTo(-70, -58, 0, -62); ctx.quadraticCurveTo(70, -58, 78, 0); ctx.closePath();
    ctx.fillStyle = gradient(ctx, -78, -62, 78, 0, [[0, '#96622e'], [1, '#5c3a1a']]);
    ctx.fill(); ctx.strokeStyle = outline; ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#2a1408';
    ctx.fillRect(-72, -96, 144, 20);
    ctx.fillStyle = '#fff6e0';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath(); ctx.moveTo(-68 + i * 16, -96); ctx.lineTo(-56 + i * 16, -96); ctx.lineTo(-62 + i * 16, -78); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-68 + i * 16, -76); ctx.lineTo(-56 + i * 16, -76); ctx.lineTo(-62 + i * 16, -90); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#c94f3d';
    ctx.beginPath(); ctx.ellipse(6, -80, 34, 9, 0.1, 0, Math.PI * 2); ctx.fill();
    for (const bx of [-58, 0, 58]) {
      ctx.fillStyle = '#3d4c55'; ctx.fillRect(bx - 9, -92, 18, 86);
      ctx.fillStyle = '#f0c674';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(bx, -78 + i * 22, 3.4, 0, Math.PI * 2); ctx.fill(); }
    }
    eye(ctx, -30, -122, 8, '#ffd166'); eye(ctx, 30, -122, 8, '#ffd166');
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-56 + i * 18, -2 + (i % 2) * 4, 7, 0, Math.PI * 2); ctx.fill(); }
  } else if (enemy.art === 'boss') {
    const rage = enemy.phase2;
    // Chain arms ending in wrecking clappers.
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const swing = Math.sin(t * 1.8 + side * 2) * 10;
      ctx.strokeStyle = '#2c3e48'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(side * 58, -118);
      ctx.quadraticCurveTo(side * 112, -96 + swing, side * 118, -34 + swing);
      ctx.stroke();
      ctx.strokeStyle = '#71858f'; ctx.lineWidth = 4; ctx.setLineDash([7, 8]);
      ctx.beginPath(); ctx.moveTo(side * 58, -118);
      ctx.quadraticCurveTo(side * 112, -96 + swing, side * 118, -34 + swing);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(side * 118, -24 + swing, 24, 0, Math.PI * 2);
      ctx.fillStyle = gradient(ctx, side * 118 - 24, -48, side * 118 + 24, 0, [[0, '#8a9aa3'], [1, '#3d4c55']]);
      ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.stroke();
      ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(side * 118, -24 + swing, 15, 0, Math.PI * 2); ctx.stroke();
    }
    // The bell body.
    ctx.beginPath();
    ctx.moveTo(-34, -198);
    ctx.quadraticCurveTo(-58, -190, -66, -150);
    ctx.quadraticCurveTo(-74, -104, -92, -62);
    ctx.quadraticCurveTo(-104, -34, -110, -18);
    ctx.lineTo(110, -18);
    ctx.quadraticCurveTo(104, -34, 92, -62);
    ctx.quadraticCurveTo(74, -104, 66, -150);
    ctx.quadraticCurveTo(58, -190, 34, -198);
    ctx.quadraticCurveTo(0, -208, -34, -198);
    ctx.closePath();
    ctx.fillStyle = gradient(ctx, -104, -196, 104, -18, rage
      ? [[0, '#8a5a3a'], [0.5, '#6e4526'], [1, '#40260f']]
      : [[0, '#7d8f96'], [0.5, '#54666f'], [1, '#2e3f49']]);
    ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = outline; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -18, 110, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#141f27'; ctx.fill();
    ctx.strokeStyle = '#f0c674'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.sin(t * 1.8) * 16, -2, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#2c3e48'; ctx.fill(); ctx.strokeStyle = outline; ctx.stroke();
    // Crown loop and carved bands.
    ctx.beginPath(); ctx.arc(0, -208, 20, Math.PI, 0);
    ctx.strokeStyle = '#54666f'; ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = 'rgba(240,198,116,0.75)'; ctx.lineWidth = 3;
    for (const by of [-64, -132]) {
      ctx.beginPath();
      for (let px = -78; px <= 78; px += 6) {
        const py = by + Math.sin(px * 0.11 + t) * 4 - Math.abs(px) * 0.06;
        if (px === -78) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Barnacles, cracks, and the burning eye-slit.
    for (let i = 0; i < 8; i++) {
      const bx = -70 + ((i * 47) % 140), by = -168 + ((i * 67) % 128);
      ctx.beginPath(); ctx.arc(bx, by, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(180,205,200,0.55)'; ctx.fill();
    }
    if (rage) {
      ctx.strokeStyle = '#ff8a3c'; ctx.lineWidth = 3.5;
      ctx.shadowColor = '#ff7a3c'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(-14, -190); ctx.lineTo(-4, -150); ctx.lineTo(-20, -112); ctx.lineTo(-8, -70); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(26, -176); ctx.lineTo(16, -132); ctx.lineTo(32, -96); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    const eyeGlow = ctx.createRadialGradient(0, -150, 2, 0, -150, 52);
    eyeGlow.addColorStop(0, rage ? 'rgba(255,110,60,0.85)' : 'rgba(255,209,102,0.8)');
    eyeGlow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = eyeGlow; ctx.fillRect(-54, -204, 108, 108);
    ctx.beginPath(); ctx.ellipse(0, -150, 30, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1a0f08'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -150, 11, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = rage ? '#ff6b3c' : '#ffd166'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -150, 4, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1a0f08'; ctx.fill();
    // Grinning mouth slit.
    ctx.strokeStyle = '#141f27'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, -104, 42, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#e8e2d0';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 13 - 5, -82 + Math.abs(i) * 3); ctx.lineTo(i * 13 + 5, -82 + Math.abs(i) * 3); ctx.lineTo(i * 13, -68 + Math.abs(i) * 3); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();

  if (enemy.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, enemy.flash * 0.55);
    ctx.beginPath();
    ctx.ellipse(x + lunge, groundY - 96 * s + bob, 72 * s, 96 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }
  if (enemy.ember > 0) {
    for (let i = 0; i < Math.min(7, enemy.ember); i++) {
      const fxPos = x - 44 * s + i * 15 * s + Math.sin(t * 9 + i * 2.4) * 4;
      const fy = groundY - 8 - Math.abs(Math.sin(t * 7 + i * 1.8)) * 26 * s;
      ctx.beginPath(); ctx.ellipse(fxPos, fy, 6 * s, 11 * s, Math.sin(t * 8 + i) * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#ff7a3c' : '#ffb45c';
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

/** Small pictograms for intents, map nodes, relics and HUD. Size s = half-extent. */
export function drawIcon(ctx, name, x, y, s, color = '#fff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, s * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  switch (name) {
    case 'sword':
      line(-s * 0.7, s * 0.7, s * 0.55, -s * 0.55);
      ctx.beginPath(); ctx.moveTo(s * 0.35, -s * 0.85); ctx.lineTo(s * 0.85, -s * 0.85); ctx.lineTo(s * 0.85, -s * 0.35); ctx.closePath(); ctx.fill();
      line(-s * 0.85, s * 0.35, -s * 0.35, s * 0.85);
      break;
    case 'swords':
      line(-s * 0.75, -s * 0.75, s * 0.45, s * 0.45);
      line(s * 0.75, -s * 0.75, -s * 0.45, s * 0.45);
      line(-s * 0.75, s * 0.75, -s * 0.3, s * 0.3);
      line(s * 0.75, s * 0.75, s * 0.3, s * 0.3);
      break;
    case 'shield':
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, -s * 0.6); ctx.lineTo(s * 0.8, s * 0.15);
      ctx.quadraticCurveTo(s * 0.8, s * 0.75, 0, s);
      ctx.quadraticCurveTo(-s * 0.8, s * 0.75, -s * 0.8, s * 0.15);
      ctx.lineTo(-s * 0.8, -s * 0.6); ctx.closePath();
      ctx.fill();
      break;
    case 'up':
      line(0, s * 0.85, 0, -s * 0.5);
      ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 0.25); ctx.lineTo(0, -s * 0.9); ctx.lineTo(s * 0.55, -s * 0.25); ctx.closePath(); ctx.fill();
      break;
    case 'hex':
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * s * 0.85, py = Math.sin(a) * s * 0.85;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2); ctx.fill();
      break;
    case 'plus':
      line(-s * 0.75, 0, s * 0.75, 0); line(0, -s * 0.75, 0, s * 0.75);
      break;
    case 'bell':
      ctx.beginPath();
      ctx.moveTo(-s * 0.28, -s * 0.85);
      ctx.quadraticCurveTo(-s * 0.34, -s * 0.2, -s * 0.78, s * 0.45);
      ctx.lineTo(s * 0.78, s * 0.45);
      ctx.quadraticCurveTo(s * 0.34, -s * 0.2, s * 0.28, -s * 0.85);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.72, s * 0.24, 0, Math.PI * 2); ctx.fill();
      break;
    case 'charge':
      ctx.beginPath();
      ctx.moveTo(s * 0.25, -s); ctx.lineTo(-s * 0.55, s * 0.15); ctx.lineTo(-s * 0.05, s * 0.15);
      ctx.lineTo(-s * 0.25, s); ctx.lineTo(s * 0.55, -s * 0.15); ctx.lineTo(s * 0.05, -s * 0.15);
      ctx.closePath(); ctx.fill();
      break;
    case 'skull':
      ctx.beginPath(); ctx.arc(0, -s * 0.15, s * 0.78, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(s * 0.45, s * 0.8); ctx.lineTo(-s * 0.45, s * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#10181f';
      ctx.beginPath(); ctx.arc(-s * 0.32, -s * 0.1, s * 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.1, s * 0.2, 0, Math.PI * 2); ctx.fill();
      break;
    case 'coin':
      ctx.beginPath(); ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,58,10,0.8)'; ctx.lineWidth = Math.max(1.5, s * 0.14);
      ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'camp':
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.9); ctx.quadraticCurveTo(s * 0.65, -s * 0.1, s * 0.4, s * 0.55);
      ctx.quadraticCurveTo(0, s * 0.85, -s * 0.4, s * 0.55);
      ctx.quadraticCurveTo(-s * 0.65, -s * 0.1, 0, -s * 0.9);
      ctx.fill();
      line(-s * 0.8, s * 0.9, s * 0.8, s * 0.65);
      line(-s * 0.8, s * 0.65, s * 0.8, s * 0.9);
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(s * 0.75, -s * 0.1, s * 0.45, s * 0.55);
      ctx.quadraticCurveTo(0, s * 0.95, -s * 0.45, s * 0.55);
      ctx.quadraticCurveTo(-s * 0.75, -s * 0.1, 0, -s);
      ctx.fill();
      break;
    case 'question':
      ctx.font = `900 ${s * 2.1}px ${SERIF}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', 0, s * 0.08);
      break;
    case 'chest':
      rr(ctx, -s * 0.9, -s * 0.25, s * 1.8, s * 1.05, s * 0.18); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.25, s * 0.9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#10181f';
      ctx.fillRect(-s * 0.16, -s * 0.3, s * 0.32, s * 0.55);
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.quadraticCurveTo(-s * 1.05, s * 0.05, -s * 0.55, -s * 0.55);
      ctx.quadraticCurveTo(-s * 0.2, -s * 0.95, 0, -s * 0.45);
      ctx.quadraticCurveTo(s * 0.2, -s * 0.95, s * 0.55, -s * 0.55);
      ctx.quadraticCurveTo(s * 1.05, s * 0.05, 0, s * 0.85);
      ctx.fill();
      break;
    case 'key':
      ctx.beginPath(); ctx.arc(-s * 0.4, -s * 0.4, s * 0.45, 0, Math.PI * 2); ctx.stroke();
      line(-s * 0.1, -s * 0.1, s * 0.8, s * 0.8);
      line(s * 0.45, s * 0.45, s * 0.85, s * 0.3);
      line(s * 0.7, s * 0.7, s * 1.0, s * 0.5);
      break;
    case 'feather':
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, s * 0.9);
      ctx.quadraticCurveTo(-s * 0.5, -s * 0.7, s * 0.8, -s * 0.9);
      ctx.quadraticCurveTo(s * 0.55, s * 0.45, -s * 0.7, s * 0.9);
      ctx.fill();
      break;
    case 'flask':
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, -s * 0.95); ctx.lineTo(s * 0.25, -s * 0.95);
      ctx.lineTo(s * 0.3, -s * 0.3);
      ctx.quadraticCurveTo(s * 0.85, s * 0.25, s * 0.6, s * 0.75);
      ctx.quadraticCurveTo(0, s * 1.0, -s * 0.6, s * 0.75);
      ctx.quadraticCurveTo(-s * 0.85, s * 0.25, -s * 0.3, -s * 0.3);
      ctx.closePath(); ctx.fill();
      break;
    case 'hourglass':
      line(-s * 0.7, -s * 0.95, s * 0.7, -s * 0.95);
      line(-s * 0.7, s * 0.95, s * 0.7, s * 0.95);
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, -s * 0.9); ctx.lineTo(s * 0.55, -s * 0.9);
      ctx.lineTo(-s * 0.55, s * 0.9); ctx.lineTo(s * 0.55, s * 0.9); ctx.closePath(); ctx.stroke();
      break;
    case 'lantern':
      rr(ctx, -s * 0.55, -s * 0.8, s * 1.1, s * 1.6, s * 0.25); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.28, s * 0.48, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'pearl':
      ctx.beginPath(); ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.ellipse(-s * 0.3, -s * 0.32, s * 0.28, s * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2); ctx.fill();
      break;
  }
  ctx.restore();
}
