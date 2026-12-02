// Taman Apung Pelangi — render.js
// Semua gambar digambar vektor di canvas (tanpa aset luar). Simbol yang
// dipakai hanya ★ ♥ ☀ (ada di font sistem) — tanpa emoji, agar tampil sama
// di browser headless maupun desktop.
import {
  CAN_MAX, CROPS, CROP_LIST, CUSTOMERS, LEVEL_XP, PLOT, PLOT_GAP, RAFTS,
  TARGET_COINS, TOTAL_DAYS, VIEW_H, VIEW_W, plotRect, seasonForDay,
} from './config.js';
import { finalScore, raftBob, sellPrice, stageOf, starRating } from './world.js';

export const SEED_CARDS = CROP_LIST.map((id, i) => ({ id, x: 16 + i * 98, y: 568, w: 92, h: 132 }));
export const ORDER_CARDS = [0, 1, 2].map((i) => ({ slot: i, x: 772, y: 128 + i * 116, w: 492, h: 104 }));
export const BUTTONS = {
  toolPlant: { id: 'toolPlant', x: 906, y: 568, w: 80, h: 44 },
  toolWater: { id: 'toolWater', x: 994, y: 568, w: 80, h: 44 },
  toolHarvest: { id: 'toolHarvest', x: 1082, y: 568, w: 80, h: 44 },
  toolHoe: { id: 'toolHoe', x: 1170, y: 568, w: 80, h: 44 },
  sell: { id: 'sell', x: 906, y: 624, w: 96, h: 44 },
  endDay: { id: 'endDay', x: 1010, y: 624, w: 140, h: 44 },
  mute: { id: 'mute', x: 1158, y: 624, w: 48, h: 44 },
  restart: { id: 'restart', x: 1214, y: 624, w: 48, h: 44 },
  refill: { id: 'refill', x: 24, y: 420, w: 220, h: 36 },
};
export const BASKET_RECT = { x: 620, y: 568, w: 270, h: 132 };
export const LAKE_RECT = { x: 16, y: 470, w: 1248, h: 74 };

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitTest(world, x, y) {
  if (world.over || !world.started) return null;
  for (let i = 0; i < world.plots.length; i += 1) {
    const r = plotRect(i);
    const rr = { x: r.x, y: r.y + raftBob(world, r.raft), w: r.w, h: r.h };
    if (inRect(x, y, rr)) return { type: 'plot', index: i };
  }
  for (const c of SEED_CARDS) if (inRect(x, y, c)) return { type: 'seed', id: c.id };
  for (const c of ORDER_CARDS) if (inRect(x, y, c)) return { type: 'order', slot: c.slot };
  for (const k of Object.keys(BUTTONS)) if (inRect(x, y, BUTTONS[k])) return { type: 'button', id: BUTTONS[k].id };
  if (inRect(x, y, BASKET_RECT)) return { type: 'basket' };
  if (inRect(x, y, LAKE_RECT)) return { type: 'lake' };
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 20 * s, y - 8 * s, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 44 * s, y, 18 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, world, index, cx, cy) {
  const p = world.plots[index];
  if (!p.crop) return;
  const crop = CROPS[p.crop];
  const stage = stageOf(p, world.day);
  if (p.wilted) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 8); ctx.lineTo(cx - 4, cy - 8);
    ctx.moveTo(cx + 8, cy + 8); ctx.lineTo(cx + 4, cy - 6);
    ctx.stroke();
    text(ctx, 'layu!', cx, cy - 18, 'bold 11px sans-serif', '#fff', 'center');
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#fff3c9';
    for (const [dx, dy] of [[-10, 4], [0, -2], [10, 5]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // Daun.
  ctx.fillStyle = crop.leaf;
  const sway = Math.sin(world.time * 1.4 + index) * 2;
  if (stage === 1) {
    ctx.beginPath(); ctx.ellipse(cx - 6 + sway, cy - 2, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6 + sway, cy - 2, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    for (const [dx, dy, rx] of [[-12, 2, -0.6], [0, -6, 0], [12, 2, 0.6], [-6, 8, -0.3], [7, 8, 0.3]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx + sway * 0.4, cy + dy, 9, 6, rx, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (stage >= 2 && stage < 3) {
    ctx.fillStyle = crop.fruit;
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(cx - 6, cy + 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, cy + 2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (stage >= 3) {
    if (crop.flower) {
      // Bunga Madu: kelopak kuning + lebah kecil di atasnya.
      ctx.fillStyle = crop.flower;
      for (let k = 0; k < 6; k += 1) {
        const a = (k / 6) * Math.PI * 2 + world.time * 0.2;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 9, cy - 4 + Math.sin(a) * 9, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath(); ctx.arc(cx, cy - 4, 6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = crop.fruit;
      const spots = [[-11, 6], [0, 9], [11, 5], [-4, -2], [8, -4]];
      for (const [dx, dy] of spots) {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(cx + dx - 2, cy + dy - 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    }
    // Kilau matang.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(cx + 14, cy - 12, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  if (p.bee) {
    ctx.fillStyle = '#ffd93c';
    ctx.beginPath(); ctx.arc(cx + 22, cy - 20, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(cx + 20, cy - 24, 2, 8);
  }
}

function drawBee(ctx, world, targetIndex) {
  // Lebah terbang dari bunga madu terdekat menuju petak target.
  let flower = -1;
  let best = 1e9;
  world.plots.forEach((p, i) => {
    if (p.crop === 'madu' && stageOf(p, world.day) >= 3) {
      const r = plotRect(i);
      const d = Math.abs(i - targetIndex);
      if (d < best) { best = d; flower = i; }
    }
  });
  if (flower < 0) return;
  const a = plotRect(flower);
  const b = plotRect(targetIndex);
  const ax = a.x + a.w / 2;
  const ay = a.y + a.h / 2 + raftBob(world, a.raft);
  const bx = b.x + b.w / 2;
  const by = b.y + b.h / 2 + raftBob(world, b.raft);
  const t = (Math.sin(world.time * 0.9 + targetIndex * 1.3) + 1) / 2;
  const x = ax + (bx - ax) * t;
  const y = ay + (by - ay) * t - Math.sin(t * Math.PI) * 26;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.ellipse(x - 3, y - 6, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath(); ctx.ellipse(x, y, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(x - 2, y - 4, 2, 8);
  ctx.fillRect(x + 2, y - 4, 2, 8);
}

function drawCrow(ctx, world, crow) {
  const r = plotRect(crow.plot);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + raftBob(world, r.raft) - 14 + Math.sin(world.time * 6) * 2;
  ctx.fillStyle = '#23232e';
  ctx.beginPath(); ctx.ellipse(cx, cy, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 12, cy - 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.moveTo(cx + 19, cy - 10); ctx.lineTo(cx + 28, cy - 7); ctx.lineTo(cx + 19, cy - 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx + 14, cy - 11, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#23232e';
  ctx.beginPath(); ctx.moveTo(cx - 14, cy + 2); ctx.lineTo(cx - 26, cy - 6); ctx.lineTo(cx - 24, cy + 8); ctx.closePath(); ctx.fill();
  // Timer makan.
  const w = 40;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, cx - w / 2, cy - 30, w, 6, 3); ctx.fill();
  ctx.fillStyle = crow.timer < 3 ? '#ff4757' : '#ffd93c';
  rr(ctx, cx - w / 2, cy - 30, Math.max(0, (w * crow.timer) / 9), 6, 3); ctx.fill();
  text(ctx, 'GAW!', cx, cy - 38, 'bold 11px sans-serif', '#fff', 'center');
}

function drawGardener(ctx, world) {
  // Tukang kebun di dermaga, memegang ember siram.
  const x = 130;
  const y = 312;
  const bob = Math.sin(world.time * 1.1) * 1.5;
  // Kaki + badan.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(x - 14, y + 34, 11, 26);
  ctx.fillRect(x + 3, y + 34, 11, 26);
  ctx.fillStyle = '#4a90d9';
  rr(ctx, x - 20, y - 6, 40, 44, 10); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.fillRect(x - 16, y - 6, 32, 8);
  // Kepala + topi jerami.
  ctx.fillStyle = '#f7cfa3';
  ctx.beginPath(); ctx.arc(x, y - 20, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath(); ctx.ellipse(x, y - 30, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a93c';
  ctx.beginPath(); ctx.arc(x, y - 32, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x - 5, y - 22, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 5, y - 22, 1.8, 0, Math.PI * 2); ctx.fill();
  // Lengan memegang ember siram (biru, dengan moncong).
  ctx.strokeStyle = '#f7cfa3';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + 14, y + 6); ctx.lineTo(x + 34, y + 16); ctx.stroke();
  ctx.fillStyle = '#3f8fd2';
  rr(ctx, x + 28, y + 8, 26, 20, 5); ctx.fill();
  ctx.fillStyle = '#2f6ea6';
  ctx.beginPath(); ctx.moveTo(x + 52, y + 12); ctx.lineTo(x + 64, y + 2); ctx.lineTo(x + 66, y + 8); ctx.lineTo(x + 54, y + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7ec8f7';
  ctx.beginPath(); ctx.arc(x + 66, y + 2, 3, 0, Math.PI * 2); ctx.fill();
  void bob;
  text(ctx, 'Walta si Tukang Kebun', x, y + 78, 'bold 12px sans-serif', '#fff', 'center');
  text(ctx, 'Ember ' + world.can + '/' + CAN_MAX + '  •  klik danau / F', x, y + 96, '11px sans-serif', '#dff3ff', 'center');
}

export function render(ctx, world) {
  const season = seasonForDay(world.day);
  // Langit.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, season.sky[0]);
  sky.addColorStop(0.55, season.sky[1]);
  sky.addColorStop(1, season.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Matahari.
  const sunX = 235;
  const sunY = 140 + Math.sin(world.time * 0.15) * 4;
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();
  // Awan melayang (posisi dari waktu sim → deterministik).
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + world.time * (6 + i * 2)) % 1400) - 100;
    cloud(ctx, cx, 130 + i * 36, 0.9 + (i % 2) * 0.4, 'rgba(255,255,255,0.7)');
  }
  if (world.weather === 'badai') {
    ctx.fillStyle = 'rgba(60,60,90,0.25)';
    ctx.fillRect(0, 0, VIEW_W, 560);
    cloud(ctx, 300, 150, 1.6, 'rgba(90,90,120,0.85)');
    cloud(ctx, 800, 190, 1.4, 'rgba(90,90,120,0.85)');
  }

  // Dermaga kayu kiri.
  ctx.fillStyle = '#8a6a45';
  rr(ctx, 16, 300, 234, 162, 10); ctx.fill();
  ctx.fillStyle = '#a87f52';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(24, 312 + i * 30, 218, 20);
  ctx.fillStyle = '#6b4e2e';
  ctx.fillRect(16, 300, 234, 8);
  drawGardener(ctx, world);
  // Tombol isi ember di dermaga.
  ctx.fillStyle = world.can >= CAN_MAX ? 'rgba(255,255,255,0.35)' : '#2f9e44';
  rr(ctx, BUTTONS.refill.x, BUTTONS.refill.y, BUTTONS.refill.w, BUTTONS.refill.h, 8); ctx.fill();
  text(ctx, 'Isi Ember (F)', 134, 438, 'bold 14px sans-serif', '#fff', 'center');

  // Danau bawah (dengan ombak).
  const lake = ctx.createLinearGradient(0, 470, 0, 544);
  lake.addColorStop(0, '#4fb3d9');
  lake.addColorStop(1, '#2b7ea6');
  ctx.fillStyle = lake;
  ctx.fillRect(16, 470, 1248, 74);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    for (let x = 20; x <= 1260; x += 16) {
      const y = 490 + i * 16 + Math.sin(x * 0.02 + world.time * 1.6 + i * 2) * 3;
      if (x === 20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Teratai.
  ctx.fillStyle = '#3fae4a';
  for (const [lx, ly] of [[60, 520], [1180, 512], [1230, 528]]) {
    ctx.beginPath(); ctx.ellipse(lx, ly, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ff9ecf';
  ctx.beginPath(); ctx.arc(60, 514, 5, 0, Math.PI * 2); ctx.fill();

  // Rakit + petak.
  for (let ri = 0; ri < RAFTS.length; ri += 1) {
    const raft = RAFTS[ri];
    const bob = raftBob(world, ri);
    const rw = raft.cols * (PLOT + PLOT_GAP) - PLOT_GAP + 28;
    const rh = raft.rows * (PLOT + PLOT_GAP) - PLOT_GAP + 28;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(raft.x + rw / 2, raft.y + rh + 14, rw / 2, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b07d4f';
    rr(ctx, raft.x, raft.y + bob, rw, rh, 12); ctx.fill();
    ctx.fillStyle = '#96683d';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(raft.x + 8, raft.y + bob + 8 + i * ((rh - 16) / 4), rw - 16, 3);
    for (let i = 0; i < 12; i += 1) {
      const index = ri * 12 + i;
      const r = plotRect(index);
      const y = r.y + bob;
      ctx.fillStyle = world.plots[index].watered ? '#5d3a1e' : '#7a4e28';
      rr(ctx, r.x, y, r.w, r.h, 8); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      for (let d = 0; d < 3; d += 1) ctx.fillRect(r.x + 8, y + 14 + d * 18, r.w - 16, 3);
      if (world.plots[index].algae) {
        ctx.fillStyle = '#4da34d';
        for (const [dx, dy] of [[-12, -6], [4, 2], [12, -10], [-2, 10]]) {
          ctx.beginPath(); ctx.arc(r.x + r.w / 2 + dx, y + r.h / 2 + dy, 9, 0, Math.PI * 2); ctx.fill();
        }
        text(ctx, 'ganggang', r.x + r.w / 2, y + r.h - 10, 'bold 9px sans-serif', '#fff', 'center');
      }
      if (world.plots[index].crop) {
        drawCrop(ctx, world, index, r.x + r.w / 2, y + r.h / 2 + 6);
        if (world.plots[index].watered && !world.plots[index].wilted) {
          ctx.fillStyle = '#6ec6ff';
          ctx.beginPath(); ctx.arc(r.x + r.w - 10, y + 10, 5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (!world.plots[index].algae) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        text(ctx, '+', r.x + r.w / 2, y + r.h / 2, 'bold 26px sans-serif', 'rgba(255,255,255,0.6)', 'center');
      }
      // Sorot petak yang dipilih alat tanam.
      if (world.tool === 'plant' && world.selectedSeed && !world.plots[index].crop && !world.plots[index].algae) {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1;
        rr(ctx, r.x + 1, y + 1, r.w - 2, r.h - 2, 8); ctx.stroke();
      }
    }
  }
  // Lebah penyerbuk.
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].bee) drawBee(ctx, world, i);
  }
  // Gagak.
  for (const crow of world.crows) drawCrow(ctx, world, crow);

  // Partikel & teks melayang.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    text(ctx, f.text, f.x, f.y, 'bold 15px sans-serif', f.color, 'center');
  }
  ctx.globalAlpha = 1;

  // Panel pesanan pelanggan (kanan).
  ctx.fillStyle = 'rgba(20,30,50,0.72)';
  rr(ctx, 764, 96, 500, 366, 14); ctx.fill();
  text(ctx, 'PESANAN PELANGGAN  —  antar dari keranjang, dapat koin + ★', 1014, 114, 'bold 14px sans-serif', '#ffd93c', 'center');
  for (const card of ORDER_CARDS) {
    const order = world.orders[card.slot];
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    rr(ctx, card.x, card.y, card.w, card.h, 10); ctx.fill();
    if (!order) {
      text(ctx, 'Pesanan selesai — pesanan baru datang besok pagi.', card.x + 20, card.y + 52, '14px sans-serif', '#667', 'left');
      continue;
    }
    const cust = CUSTOMERS.find((c) => c.id === order.customer) || CUSTOMERS[0];
    const crop = CROPS[order.crop];
    const have = world.basket[order.crop];
    const ok = have >= order.qty;
    // Wajah pelanggan (vektor, tanpa emoji).
    ctx.fillStyle = cust.color;
    ctx.beginPath(); ctx.arc(card.x + 34, card.y + 36, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7cfa3';
    ctx.beginPath(); ctx.arc(card.x + 34, card.y + 38, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(card.x + 28, card.y + 36, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(card.x + 40, card.y + 36, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(card.x + 34, card.y + 42, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    text(ctx, cust.name, card.x + 66, card.y + 26, 'bold 16px sans-serif', '#223', 'left');
    text(ctx, 'minta ' + order.qty + '× ' + crop.name + '  (kamu: ' + have + ')', card.x + 66, card.y + 50, '15px sans-serif', '#445', 'left');
    // Ikon hasil panen mini.
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(card.x + 66, card.y + 76, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(card.x + 66, card.y + 66, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, 'Hadiah: +' + order.reward + ' koin  +1 ★', card.x + 84, card.y + 76, 'bold 14px sans-serif', '#b07d00', 'left');
    // Tombol Antar.
    ctx.fillStyle = ok ? '#2f9e44' : 'rgba(120,120,130,0.55)';
    rr(ctx, card.x + card.w - 118, card.y + 30, 96, 44, 8); ctx.fill();
    text(ctx, ok ? 'ANTAR ✓' : 'BELUM CUKUP', card.x + card.w - 70, card.y + 53, 'bold 11px sans-serif', '#fff', 'center');
  }

  // Panel bawah: toko benih.
  ctx.fillStyle = 'rgba(20,30,50,0.72)';
  rr(ctx, 8, 556, 1264, 236, 14); ctx.fill();
  text(ctx, 'TOKO BENIH — klik kartu untuk beli, klik petak kosong untuk menanam', 16, 566, 'bold 12px sans-serif', '#ffd93c', 'left');
  for (const card of SEED_CARDS) {
    const crop = CROPS[card.id];
    const locked = crop.level > world.level;
    const selected = world.selectedSeed === card.id;
    ctx.fillStyle = selected ? '#fff7d6' : 'rgba(255,255,255,0.94)';
    rr(ctx, card.x, card.y, card.w, card.h, 10); ctx.fill();
    if (locked) {
      ctx.fillStyle = 'rgba(40,40,60,0.55)';
      rr(ctx, card.x, card.y, card.w, card.h, 10); ctx.fill();
    }
    ctx.strokeStyle = selected ? '#f2a541' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = selected ? 3 : 1;
    rr(ctx, card.x, card.y, card.w, card.h, 10); ctx.stroke();
    // Ikon tanaman.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(card.x + 46, card.y + 34, 16, 9, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(card.x + 46, card.y + 34, 16, 9, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.flower || crop.fruit;
    ctx.beginPath(); ctx.arc(card.x + 46, card.y + 28, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.short, card.x + 46, card.y + 62, 'bold 13px sans-serif', '#223', 'center');
    text(ctx, crop.key + ' • ' + crop.seedPrice + ' koin', card.x + 46, card.y + 80, '12px sans-serif', '#445', 'center');
    text(ctx, 'punya: ' + world.seeds[card.id], card.x + 46, card.y + 98, 'bold 12px sans-serif', '#2f7d32', 'center');
    if (locked) text(ctx, 'Terkunci Lv ' + crop.level, card.x + 46, card.y + 116, 'bold 12px sans-serif', '#fff', 'center');
    else if (crop.fav === season.id) text(ctx, '★ musim favorit!', card.x + 46, card.y + 116, 'bold 11px sans-serif', '#b07d00', 'center');
    else text(ctx, 'tumbuh ' + crop.days + ' hari', card.x + 46, card.y + 116, '11px sans-serif', '#667', 'center');
  }

  // Keranjang panen.
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  rr(ctx, BASKET_RECT.x, BASKET_RECT.y, BASKET_RECT.w, BASKET_RECT.h, 10); ctx.fill();
  text(ctx, 'KERANJANG PANEN', BASKET_RECT.x + 12, BASKET_RECT.y + 16, 'bold 13px sans-serif', '#223', 'left');
  CROP_LIST.forEach((id, i) => {
    const crop = CROPS[id];
    const bx = BASKET_RECT.x + 12 + (i % 3) * 88;
    const by = BASKET_RECT.y + 34 + Math.floor(i / 3) * 48;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(bx + 8, by + 10, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.short + ': ' + world.basket[id], bx + 20, by + 10, '13px sans-serif', '#223', 'left');
    text(ctx, 'jual ' + sellPrice(crop, world.day) + ' k', bx + 20, by + 30, '11px sans-serif', '#667', 'left');
  });

  // Tombol alat & aksi.
  const toolBtn = (b, label, active) => {
    ctx.fillStyle = active ? '#f2a541' : 'rgba(255,255,255,0.94)';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 'bold 13px sans-serif', active ? '#fff' : '#223', 'center');
  };
  toolBtn(BUTTONS.toolPlant, 'Tanam (Q)', world.tool === 'plant');
  toolBtn(BUTTONS.toolWater, 'Siram (W)', world.tool === 'water');
  toolBtn(BUTTONS.toolHarvest, 'Panen (E)', world.tool === 'harvest');
  toolBtn(BUTTONS.toolHoe, 'Cangkul (X)', world.tool === 'hoe');
  ctx.fillStyle = '#2f9e44';
  rr(ctx, BUTTONS.sell.x, BUTTONS.sell.y, BUTTONS.sell.w, BUTTONS.sell.h, 8); ctx.fill();
  text(ctx, 'Jual (J)', BUTTONS.sell.x + 48, BUTTONS.sell.y + 22, 'bold 13px sans-serif', '#fff', 'center');
  ctx.fillStyle = '#e26d2f';
  rr(ctx, BUTTONS.endDay.x, BUTTONS.endDay.y, BUTTONS.endDay.w, BUTTONS.endDay.h, 8); ctx.fill();
  text(ctx, 'Akhiri Hari', BUTTONS.endDay.x + 70, BUTTONS.endDay.y + 22, 'bold 14px sans-serif', '#fff', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  rr(ctx, BUTTONS.mute.x, BUTTONS.mute.y, BUTTONS.mute.w, BUTTONS.mute.h, 8); ctx.fill();
  text(ctx, 'M', BUTTONS.mute.x + 24, BUTTONS.mute.y + 22, 'bold 15px sans-serif', world.muted ? '#999' : '#223', 'center');
  rr(ctx, BUTTONS.restart.x, BUTTONS.restart.y, BUTTONS.restart.w, BUTTONS.restart.h, 8); ctx.fill();
  text(ctx, 'R', BUTTONS.restart.x + 24, BUTTONS.restart.y + 22, 'bold 16px sans-serif', '#223', 'center');
  text(ctx, 'Alat aktif: ' + ({ plant: 'Tanam', water: 'Siram', harvest: 'Panen', hoe: 'Cangkul' })[world.tool] + '  •  Benih dipilih: ' + CROPS[world.selectedSeed].name, 906, 692, '13px sans-serif', '#fff', 'left');
  text(ctx, 'Klik kanan petak = siram cepat  •  Spasi = akhiri hari  •  R = ulang', 906, 712, '12px sans-serif', '#cfe0f0', 'left');

  // Kalender musim (kanan atas, 21 sel).
  const calX = 772;
  const calW = 492;
  const cellW = calW / TOTAL_DAYS;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const s = seasonForDay(d);
    const cx = calX + (d - 1) * cellW;
    ctx.fillStyle = d === world.day ? '#fff' : s.sky[1];
    if (d < world.day) ctx.globalAlpha = 0.55;
    rr(ctx, cx + 1, 68, cellW - 2, 22, 4); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = d === world.day ? '#223' : '#445';
    text(ctx, String(d), cx + cellW / 2, 79, 'bold 11px sans-serif', d === world.day ? '#223' : '#445', 'center');
  }
  text(ctx, 'KALENDER MUSIM', 772, 62, 'bold 11px sans-serif', '#fff', 'left');

  // Pesan (pill tengah atas).
  if (world.message) {
    ctx.font = 'bold 14px sans-serif';
    const w = Math.min(480, ctx.measureText(world.message).width + 28);
    ctx.fillStyle = 'rgba(20,30,50,0.8)';
    rr(ctx, 505 - w / 2, 68, w, 24, 12); ctx.fill();
    text(ctx, world.message, 505, 80, 'bold 13px sans-serif', '#fff', 'center');
  }

  // HUD atas.
  ctx.fillStyle = 'rgba(20,30,50,0.78)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  let hx = 18;
  for (let i = 0; i < 3; i += 1) {
    text(ctx, '♥', hx, 28, 'bold 26px sans-serif', i < world.hearts ? '#ff5b6e' : 'rgba(255,255,255,0.25)', 'left');
    hx += 30;
  }
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(122, 28, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b07d00';
  text(ctx, '¢', 122, 29, 'bold 13px sans-serif', '#fff', 'center');
  text(ctx, 'Skor ' + world.coins, 140, 29, 'bold 20px sans-serif', '#fff', 'left');
  text(ctx, '★ ' + world.stars, 268, 29, 'bold 20px sans-serif', '#ffd93c', 'left');
  text(ctx, 'Hari ' + Math.min(world.day, TOTAL_DAYS) + '/' + TOTAL_DAYS + '  •  ' + season.name, 400, 29, 'bold 20px sans-serif', '#fff', 'left');
  const wicon = world.weather === 'cerah' ? '☀ ' : '';
  text(ctx, wicon + ' ' + ({ cerah: 'Cerah', hujan: 'Hujan', badai: 'Badai' })[world.weather], 660, 29, 'bold 18px sans-serif', '#dff3ff', 'left');
  text(ctx, 'Lv ' + world.level, 800, 29, 'bold 18px sans-serif', '#fff', 'left');
  // Bar XP: dari ambang level saat ini ke ambang berikutnya.
  const xpPrev = LEVEL_XP[world.level - 1];
  const xpNext = world.level >= 4 ? LEVEL_XP[4] : LEVEL_XP[world.level];
  const xpInto = world.xp - xpPrev;
  const xpNeed = Math.max(1, xpNext - xpPrev);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 850, 20, 110, 12, 6); ctx.fill();
  ctx.fillStyle = '#9be15d';
  rr(ctx, 850, 20, Math.max(4, 110 * Math.min(1, xpInto / Math.max(1, xpNeed))), 12, 6); ctx.fill();
  text(ctx, 'Energi ' + world.energy + '/' + 50, 980, 29, 'bold 16px sans-serif', '#fff', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 1100, 20, 90, 12, 6); ctx.fill();
  ctx.fillStyle = world.energy < 10 ? '#ff5b6e' : '#6ec6ff';
  rr(ctx, 1100, 20, Math.max(4, 90 * (world.energy / 50)), 12, 6); ctx.fill();
  text(ctx, 'Target ' + TARGET_COINS, 1198, 29, 'bold 14px sans-serif', '#ffd93c', 'left');

  // Ember siram mengikuti kursor saat alat siram aktif.
  if (world.started && !world.over && world.tool === 'water' && world.mouse) {
    const mx = world.mouse.x;
    const my = world.mouse.y;
    ctx.fillStyle = '#3f8fd2';
    rr(ctx, mx - 12, my - 26, 24, 18, 4); ctx.fill();
    ctx.fillStyle = '#2f6ea6';
    ctx.beginPath(); ctx.moveTo(mx + 10, my - 22); ctx.lineTo(mx + 22, my - 30); ctx.lineTo(mx + 24, my - 25); ctx.lineTo(mx + 12, my - 16); ctx.closePath(); ctx.fill();
    if (world.can > 0) {
      ctx.fillStyle = '#6ec6ff';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath(); ctx.arc(mx + 24 + i * 3, my - 18 + i * 6, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  if (!world.started) drawTitle(ctx, world);
  if (world.over) drawGameOver(ctx, world);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(15,25,45,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'TAMAN APUNG PELANGI', 640, 180, 'bold 58px sans-serif', '#ffd93c', 'center');
  text(ctx, 'Kebun apung di danau langit — tanam, siram, panen, antar pesanan!', 640, 232, 'bold 22px sans-serif', '#fff', 'center');
  const lines = [
    '1. Pilih benih di toko bawah, klik petak kosong di rakit untuk menanam.',
    '2. Siram tiap hari (ember 12×, isi ulang gratis di danau). Hujan menyiram gratis!',
    '3. Panen yang matang ke keranjang — jual semua, atau antar pesanan pelanggan (+★).',
    '4. Bunga Madu memanggil lebah: lebah menyerbuki tanaman tetangga (+hasil panen).',
    '5. Awas gagak pencuri panen & tanaman layu — hati tinggal ' + MAX_HEARTS + '!',
    'Target: kumpulkan ' + TARGET_COINS + ' koin dalam ' + TOTAL_DAYS + ' hari untuk ★★★.',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 300 + i * 34, '17px sans-serif', '#eaf4ff', 'center'));
  ctx.fillStyle = '#f2a541';
  rr(ctx, 490, 540, 300, 56, 12); ctx.fill();
  text(ctx, '▶  MULAI BERKEBUN', 640, 568, 'bold 22px sans-serif', '#fff', 'center');
  text(ctx, 'Klik di mana saja / tekan Enter', 640, 620, '15px sans-serif', '#cfe0f0', 'center');
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(15,25,45,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  rr(ctx, 340, 130, 600, 500, 18); ctx.fill();
  text(ctx, world.won ? 'PANEN RAYA! ★★★' : 'MUSIM SELESAI', 640, 180, 'bold 40px sans-serif', world.won ? '#2f9e44' : '#223', 'center');
  text(ctx, world.reason, 640, 224, '16px sans-serif', '#445', 'center');
  text(ctx, 'SKOR AKHIR  ' + finalScore(world), 640, 292, 'bold 34px sans-serif', '#b07d00', 'center');
  const stars = starRating(world);
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 340, 'bold 34px sans-serif', '#f2a541', 'center');
  const rows = [
    ['Koin', String(world.coins) + '  (target ' + TARGET_COINS + ')'],
    ['Bintang pesanan', String(world.stars)],
    ['Panen', String(world.stats.harvested) + ' tanaman'],
    ['Pesanan terkirim', String(world.stats.delivered)],
    ['Gagak diusir', String(world.stats.shooed)],
    ['Level akhir', 'Lv ' + world.level + '  •  ' + world.xp + ' XP'],
    ['Hari tercapai', 'Hari ' + Math.min(world.day, TOTAL_DAYS) + '/' + TOTAL_DAYS],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 420, 388 + i * 28, '16px sans-serif', '#445', 'left');
    text(ctx, v, 860, 388 + i * 28, 'bold 16px sans-serif', '#223', 'right');
  });
  text(ctx, 'Tekan R untuk main lagi', 640, 600, 'bold 17px sans-serif', '#e26d2f', 'center');
}
