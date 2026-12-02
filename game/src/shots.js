// Taman Apung Pelangi — shots.js
// Adegan screenshot deterministik. Setiap adegan memainkan ulang aturan asli
// dari dunia ber-seed baru lewat plantSeed / waterPlot / harvestPlot /
// endDay yang sama dengan yang dipakai pemain — jadi frame-nya adalah
// permainan sungguhan, dan seed yang sama selalu memberi frame yang sama.
import { CROPS, STEP } from './config.js';
import {
  applyTool, buySeed, clearPlot, deliverOrder, endDay, harvestPlot, plantSeed,
  refillCan, refillOrders, resetWorld, sellAll, waterPlot,
} from './world.js';

function plantRow(world, cropId, start, count) {
  world.selectedSeed = cropId;
  for (let i = 0; i < count; i += 1) plantSeed(world, start + i);
}

function waterAll(world) {
  refillCan(world);
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) waterPlot(world, i);
  }
}

function hoeAlgae(world) {
  world.tool = 'hoe';
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].algae) clearPlot(world, i);
  }
  world.tool = 'plant';
}

function harvestAll(world) {
  for (let i = 0; i < world.plots.length; i += 1) {
    if (world.plots[i].crop) harvestPlot(world, i);
  }
}

function stepSome(world, seconds) {
  // Majukan jam sim (awan, ombak, lebah) tanpa mengubah aturan hari.
  world.time += seconds;
}

function richGarden(world) {
  // Kebun penuh yang hidup: semua rakit tertanam, tahap tumbuh campur.
  world.started = true;
  world.coins = 186;
  world.stars = 2;
  world.xp = 120;
  world.level = 3;
  world.energy = 34;
  world.seeds = { wortel: 6, tomat: 6, labu: 4, cabai: 4, stroberi: 4, madu: 2 };
  world.weather = 'cerah';
  // Pesanan segar sesuai level 3 (lebih banyak jenis tanaman).
  world.orders = [null, null, null];
  refillOrders(world);
  plantRow(world, 'wortel', 0, 6);
  plantRow(world, 'tomat', 6, 6);
  plantRow(world, 'labu', 12, 4);
  plantRow(world, 'cabai', 16, 4);
  plantRow(world, 'stroberi', 20, 4);
  waterAll(world);
  endDay(world);
  waterAll(world);
  endDay(world);
  // Sehabis 2 hari: wortel matang, tomat hampir matang, sisanya tumbuh.
  world.energy = 34;
  world.selectedSeed = 'tomat';
  world.tool = 'water';
  stepSome(world, 6);
}

export function stageShot(name, world) {
  resetWorld(world, 1);
  world.started = true;
  let mode = 'play';
  if (name === 'plant') {
    world.message = 'Hari pertama! Pilih benih, lalu klik petak kosong di rakit.';
    world.messageTime = 99;
    world.selectedSeed = 'wortel';
    world.tool = 'plant';
    plantRow(world, 'wortel', 0, 4);
    plantRow(world, 'tomat', 6, 3);
    stepSome(world, 4);
  } else if (name === 'harvest') {
    richGarden(world);
    world.weather = 'cerah';
    // Panen separuh: sisanya tetap matang agar frame menunjukkan banyak tahap.
    for (let i = 0; i < world.plots.length; i += 1) {
      if (i % 2 === 0 && world.plots[i].crop) harvestPlot(world, i);
    }
    deliverOrder(world, 0);
    world.message = 'Panen besar! Keranjang penuh — antar pesanan pelanggan.';
    world.messageTime = 99;
    world.tool = 'harvest';
    world.selectedSeed = 'stroberi';
    stepSome(world, 6);
  } else if (name === 'end') {
    richGarden(world);
    // Main sampai musim habis lewat aturan asli.
    for (let d = 0; d < 30 && !world.over; d += 1) {
      hoeAlgae(world);
      waterAll(world);
      harvestAll(world);
      sellAll(world);
      deliverOrder(world, 0);
      deliverOrder(world, 1);
      world.energy = 999;
      plantRow(world, 'wortel', 0, 6);
      plantRow(world, 'tomat', 6, 6);
      plantRow(world, 'labu', 12, 4);
      world.energy = 50;
      endDay(world);
    }
    stepSome(world, 3);
    mode = 'over';
  } else {
    // start: kebun kaya di tengah permainan (cover).
    richGarden(world);
    world.weather = 'cerah';
    world.message = 'Hari ke-' + world.day + ' — siram tanamanmu, antar pesanan pelanggan!';
    world.messageTime = 99;
    stepSome(world, 8);
  }
  world.floats.length = 0;
  world.particles.length = 0;
  return mode;
}

export function shotNames() {
  return ['start', 'plant', 'harvest', 'end'];
}

export { CROPS, STEP, buySeed, applyTool };
