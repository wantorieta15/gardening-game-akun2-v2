// Taman Apung Pelangi — world.js (revisi struktural, perilaku byte-identik)
// Simulasi murni (tanpa DOM): state, aturan, dan semua aksi pemain.
// Deterministik: RNG ber-seed + fixed timestep; tidak ada Math.random,
// Date.now, atau performance.now di file ini.
//
// Revisi: modul ini ditulis ulang dari struktur datar berbasis fungsi
// lepas menjadi beberapa lapisan kecil — pabrik state, penjaga aksi,
// tabel dispatch alat, dan sub-langkah hari/tick yang terpisah — supaya
// tiap aturan bisa dibaca tanpa menelusuri satu file panjang. Urutan
// pemanggilan RNG, string pesan, konstanta, dan bentuk state TIDAK
// berubah: snapshot simulasi sebelum vs sesudah rewrite identik.
import {
  CAN_MAX, CROPS, CROP_LIST, CUSTOMERS, LEVEL_XP, MAX_HEARTS, PLOT_COUNT,
  START_COINS, START_ENERGY, STEP, TARGET_COINS, TOTAL_DAYS, XP,
  plotRect, seasonForDay,
} from './config.js';
import { makeRng } from './random.js';

export { STEP };

// ---------------------------------------------------------------------------
// Aturan murni: hanya membaca angka, tidak menyentuh state maupun RNG.
// ---------------------------------------------------------------------------

export function levelForXp(xp) {
  const reached = LEVEL_XP.reduce((lv, threshold, i) => (xp >= threshold ? i + 1 : lv), 1);
  return Math.min(reached, 4);
}

export function effDays(crop, day) {
  const season = seasonForDay(day);
  const favBonus = crop.fav === season.id ? 1 : 0;
  return Math.max(1, crop.days - favBonus);
}

export function stageOf(plot, day) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const eff = effDays(crop, day);
  if (plot.growth >= eff) return 3;
  return Math.min(2, Math.floor((plot.growth / eff) * 3));
}

export function sellPrice(crop, day) {
  const season = seasonForDay(day);
  return crop.fav === season.id ? Math.ceil(crop.sell * 1.25) : crop.sell;
}

export function raftBob(world, raftIndex) {
  const phase = raftIndex === 0 ? 0.0 : 1.7;
  return Math.sin(world.time * 0.9 + phase) * 3;
}

export function plotCenter(world, index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 + raftBob(world, r.raft) };
}

// Satu tanaman dianggap matang bila ada dan sudah melewati hari efektifnya.
function isRipe(plot, day) {
  return Boolean(plot.crop) && stageOf(plot, day) >= 3;
}

function ripeIndexes(world) {
  const out = [];
  world.plots.forEach((p, i) => { if (isRipe(p, world.day)) out.push(i); });
  return out;
}

export function finalScore(world) {
  const fromCoins = world.coins;
  const fromStars = world.stars * 40;
  const fromHarvest = world.stats.harvested * 3;
  const fromLevel = world.level * 15;
  return fromCoins + fromStars + fromHarvest + fromLevel;
}

// Tangga bintang: (ambang koin, bintang), dari tinggi ke rendah.
const STAR_STEPS = [[TARGET_COINS, 3], [350, 2], [200, 1]];

export function starRating(world) {
  for (const [need, stars] of STAR_STEPS) {
    if (world.coins >= need) return stars;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Pabrik state.
// ---------------------------------------------------------------------------

function newPlot() {
  return { crop: null, growth: 0, watered: false, dryDays: 0, wilted: false, algae: false, bee: false };
}

function zeroCounts() {
  const counts = {};
  for (const id of CROP_LIST) counts[id] = 0;
  return counts;
}

function startingSeeds() {
  const seeds = zeroCounts();
  seeds.wortel = 4;
  seeds.tomat = 3;
  return seeds;
}

export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    day: 1,
    coins: START_COINS,
    stars: 0,
    xp: 0,
    level: 1,
    energy: START_ENERGY,
    hearts: MAX_HEARTS,
    can: CAN_MAX,
    tool: 'plant',
    selectedSeed: 'wortel',
    plots: Array.from({ length: PLOT_COUNT }, () => newPlot()),
    basket: zeroCounts(),
    seeds: startingSeeds(),
    orders: [null, null, null],
    crows: [],
    crowIn: 20,
    weather: 'cerah',
    time: 0,
    dayTime: 0,
    over: false,
    won: false,
    reason: '',
    stats: { planted: 0, watered: 0, harvested: 0, delivered: 0, shooed: 0, sold: 0, earned: 0 },
    floats: [],
    particles: [],
    message: '',
    messageTime: 0,
    muted: false,
    started: false,
    paused: false,
  };
  rollWeather(world);
  refillOrders(world);
  return world;
}

export function resetWorld(world, seed) {
  const fresh = createWorld(seed === undefined ? world.seed : seed);
  const keepMuted = world.muted;
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.muted = keepMuted;
}

// ---------------------------------------------------------------------------
// Efek kecil: pesan, teks melayang, partikel, XP.
// ---------------------------------------------------------------------------

export function setMessage(world, text) {
  world.message = text;
  world.messageTime = 4;
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#fff', t: 0, life: 1.4 });
}

function burst(world, x, y, color, n) {
  const count = n || 10;
  for (let i = 0; i < count; i += 1) {
    const a = world.rng.next() * Math.PI * 2;
    const sp = 30 + world.rng.next() * 70;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      color, t: 0, life: 0.7 + world.rng.next() * 0.4, size: 2 + world.rng.next() * 3,
    });
  }
}

export function addXp(world, n) {
  world.xp += n;
  const lv = levelForXp(world.xp);
  if (lv > world.level) {
    world.level = lv;
    const unlocked = CROP_LIST.filter((id) => CROPS[id].level === lv);
    setMessage(world, 'Naik ke Level ' + lv + '! Benih baru: ' + unlocked.map((id) => CROPS[id].name).join(', '));
  }
}

// ---------------------------------------------------------------------------
// Penjaga aksi: permainan berakhir dan energi.
// ---------------------------------------------------------------------------

function isAlive(world) {
  return !world.over;
}

// Ambil energi bila cukup; gagal tanpa mengubah apa pun (pesan diatur pemanggil).
function takeEnergy(world, cost) {
  if (world.energy < cost) return false;
  world.energy -= cost;
  return true;
}

const ENERGY_MSG = 'Energi habis! Akhiri hari untuk memulihkan.';

// ---------------------------------------------------------------------------
// Cuaca, pesanan, lebah.
// ---------------------------------------------------------------------------

function shuffleWith(rng, arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = rng.int(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function rollWeather(world) {
  const r = world.rng.next();
  world.weather = r < 0.55 ? 'cerah' : (r < 0.8 ? 'hujan' : 'badai');
  if (world.weather === 'hujan' || world.weather === 'badai') {
    for (let i = 0; i < world.plots.length; i += 1) {
      if (world.plots[i].crop) world.plots[i].watered = true;
    }
  }
  if (world.weather === 'badai') {
    const hits = 1 + world.rng.int(2);
    for (let i = 0; i < hits; i += 1) {
      const idx = world.rng.int(PLOT_COUNT);
      const p = world.plots[idx];
      if (p.crop && p.growth > 0) p.growth -= 1;
    }
  }
}

// Tanaman yang boleh dipesan: yang sudah terbuka levelnya, diutamakan yang
// belum ada di pesanan aktif.
function orderCropPool(world, avoidCrops) {
  const unlocked = CROP_LIST.filter((id) => CROPS[id].level <= world.level);
  const varied = unlocked.filter((id) => !avoidCrops || !avoidCrops.has(id));
  return varied.length > 0 ? varied : unlocked;
}

function randomOrder(world, avoidCrops) {
  const pool = orderCropPool(world, avoidCrops);
  const crop = CROPS[world.rng.pick(pool)];
  const qty = 2 + world.rng.int(3);
  const reward = Math.round(qty * sellPrice(crop, world.day) * 1.5) + world.day;
  return { customer: world.rng.pick(CUSTOMERS).id, crop: crop.id, qty, reward, stars: 1 };
}

export function refillOrders(world) {
  // Tiga pelanggan berbeda: pelanggan yang sudah punya pesanan aktif tidak
  // mendapat pesanan kedua.
  const used = new Set(world.orders.filter(Boolean).map((o) => o.customer));
  const free = CUSTOMERS.map((c) => c.id).filter((id) => !used.has(id));
  shuffleWith(world.rng, free);
  const usedCrops = new Set(world.orders.filter(Boolean).map((o) => o.crop));
  for (let i = 0; i < 3; i += 1) {
    if (!world.orders[i]) {
      const order = randomOrder(world, usedCrops);
      usedCrops.add(order.crop);
      order.customer = free.pop() || order.customer;
      world.orders[i] = order;
    }
  }
}

function assignBees(world) {
  for (const p of world.plots) p.bee = false;
  const flowers = [];
  const targets = [];
  world.plots.forEach((p, i) => {
    if (p.crop === 'madu' && stageOf(p, world.day) >= 3) flowers.push(i);
    else if (p.crop && p.crop !== 'madu' && stageOf(p, world.day) < 3) targets.push(i);
  });
  const bees = Math.min(3, flowers.length);
  for (let b = 0; b < bees; b += 1) {
    if (targets.length === 0) break;
    const t = targets.splice(world.rng.int(targets.length), 1)[0];
    world.plots[t].bee = true;
  }
}

// ---------------------------------------------------------------------------
// Aksi pemain.
// ---------------------------------------------------------------------------

export function buySeed(world, cropId) {
  if (!isAlive(world)) return false;
  const crop = CROPS[cropId];
  if (!crop || crop.level > world.level) return false;
  if (world.coins < crop.seedPrice) {
    setMessage(world, 'Koin tidak cukup untuk ' + crop.name + ' (' + crop.seedPrice + ' koin).');
    return false;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] += 1;
  setMessage(world, 'Beli 1 benih ' + crop.name + '.');
  return true;
}

export function plantSeed(world, index) {
  if (!isAlive(world)) return false;
  const p = world.plots[index];
  if (!p || p.crop || p.algae) return false;
  const crop = CROPS[world.selectedSeed];
  if (!crop || crop.level > world.level) return false;
  if (world.seeds[world.selectedSeed] <= 0) {
    setMessage(world, 'Benih ' + crop.name + ' habis — beli dulu di toko benih bawah.');
    return false;
  }
  if (!takeEnergy(world, 2)) { setMessage(world, ENERGY_MSG); return false; }
  world.seeds[world.selectedSeed] -= 1;
  p.crop = world.selectedSeed;
  p.growth = 0;
  p.watered = false;
  p.dryDays = 0;
  p.wilted = false;
  world.stats.planted += 1;
  addXp(world, XP.plant);
  const c = plotCenter(world, index);
  burst(world, c.x, c.y, '#9be15d', 8);
  return true;
}

export function waterPlot(world, index) {
  if (!isAlive(world)) return false;
  const p = world.plots[index];
  if (!p || !p.crop || p.watered) return false;
  if (world.can <= 0) {
    setMessage(world, 'Ember siram kosong! Klik danau / tekan F untuk mengisi ulang.');
    return false;
  }
  if (!takeEnergy(world, 1)) { setMessage(world, ENERGY_MSG); return false; }
  world.can -= 1;
  p.watered = true;
  p.dryDays = 0;
  p.wilted = false;
  world.stats.watered += 1;
  addXp(world, XP.water);
  const c = plotCenter(world, index);
  burst(world, c.x, c.y - 10, '#6ec6ff', 10);
  return true;
}

export function harvestPlot(world, index) {
  if (!isAlive(world)) return false;
  const p = world.plots[index];
  if (!p || !p.crop || stageOf(p, world.day) < 3) return false;
  if (!takeEnergy(world, 1)) { setMessage(world, ENERGY_MSG); return false; }
  const crop = CROPS[p.crop];
  const gain = 1 + (p.bee ? 1 : 0);
  world.basket[p.crop] += gain;
  world.stats.harvested += gain;
  addXp(world, XP.harvest);
  const c = plotCenter(world, index);
  addFloat(world, c.x, c.y - 20, '+' + gain + ' ' + crop.short, '#ffd93c');
  burst(world, c.x, c.y, crop.fruit, 12);
  world.plots[index] = newPlot();
  return true;
}

export function clearPlot(world, index) {
  if (!isAlive(world)) return false;
  const p = world.plots[index];
  if (!p || (!p.algae && !p.crop)) return false;
  if (!takeEnergy(world, 1)) return false;
  if (p.algae) {
    p.algae = false;
    addXp(world, XP.clear);
    return true;
  }
  // Cangkul tanaman yang layu / tidak diinginkan.
  world.plots[index] = newPlot();
  return true;
}

export function shooCrow(world, crowIndex) {
  if (!isAlive(world)) return false;
  const crow = world.crows[crowIndex];
  if (!crow || !takeEnergy(world, 1)) return false;
  world.crows.splice(crowIndex, 1);
  world.stats.shooed += 1;
  addXp(world, XP.shoo);
  const c = plotCenter(world, crow.plot);
  addFloat(world, c.x, c.y - 24, 'Shoo!', '#fff');
  burst(world, c.x, c.y - 10, '#888', 8);
  setMessage(world, 'Gagak diusir! Tanamanmu selamat.');
  return true;
}

export function refillCan(world) {
  if (!isAlive(world)) return false;
  if (world.can >= CAN_MAX) return false;
  world.can = CAN_MAX;
  setMessage(world, 'Ember diisi penuh dari danau. (' + CAN_MAX + ' siraman)');
  return true;
}

export function sellAll(world) {
  if (!isAlive(world)) return 0;
  let total = 0;
  for (const id of CROP_LIST) {
    const n = world.basket[id];
    if (n > 0) {
      total += n * sellPrice(CROPS[id], world.day);
      world.stats.sold += n;
      world.basket[id] = 0;
    }
  }
  if (total > 0) {
    world.coins += total;
    world.stats.earned += total;
    setMessage(world, 'Keranjang terjual: +' + total + ' koin!');
  } else {
    setMessage(world, 'Keranjang masih kosong — panen dulu, baru jual.');
  }
  return total;
}

export function deliverOrder(world, slot) {
  if (!isAlive(world)) return false;
  const order = world.orders[slot];
  if (!order) return false;
  if (world.basket[order.crop] < order.qty) {
    setMessage(world, 'Kurang ' + CROPS[order.crop].name + ' — butuh ' + order.qty + ', kamu punya ' + world.basket[order.crop] + '.');
    return false;
  }
  world.basket[order.crop] -= order.qty;
  world.coins += order.reward;
  world.stars += order.stars;
  world.stats.delivered += 1;
  world.stats.earned += order.reward;
  addXp(world, XP.deliver);
  const cust = CUSTOMERS.find((c) => c.id === order.customer);
  setMessage(world, 'Pesanan ' + (cust ? cust.name : '') + ' terkirim! +' + order.reward + ' koin, +1 ★.');
  world.orders[slot] = null;
  return true;
}

// Alat aktif → aksi petak yang sama. Alat tak dikenal tidak melakukan apa pun.
const TOOL_ACTIONS = {
  plant: plantSeed,
  water: waterPlot,
  harvest: harvestPlot,
  hoe: clearPlot,
};

export function applyTool(world, index) {
  const fn = TOOL_ACTIONS[world.tool];
  return fn ? fn(world, index) : false;
}

export function loseHeart(world, why) {
  world.hearts -= 1;
  setMessage(world, why + ' (−1 ♥)');
  if (world.hearts <= 0) {
    world.hearts = 0;
    endGame(world, 'Kebunmu layu — semua hati habis.');
  }
}

export function endGame(world, reason) {
  world.over = true;
  world.won = world.coins >= TARGET_COINS;
  world.reason = reason;
}

// ---------------------------------------------------------------------------
// Pergantian hari.
// ---------------------------------------------------------------------------

// Satu petak melewati satu malam. Kembalikan 'dead' bila tanamannya mati
// kekeringan (pemanggil mengganti petak dan mengurangi hati).
function growOneNight(world, p) {
  if (!p.crop) return null;
  if (p.watered) {
    p.growth += 1;
    if (p.bee) p.growth += 1;
    p.watered = false;
    p.dryDays = 0;
    p.wilted = false;
    return null;
  }
  p.dryDays += 1;
  if (p.dryDays >= 2 && !p.wilted) {
    p.wilted = true;
    setMessage(world, 'Ada tanaman layu — siram sebelum mati!');
    return null;
  }
  return p.wilted ? 'dead' : null;
}

export function endDay(world) {
  if (!isAlive(world)) return;
  // Pertumbuhan: tanaman yang disiram tumbuh; favorit musim + lebah = bonus.
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (growOneNight(world, p) === 'dead') {
      world.plots[i] = newPlot();
      loseHeart(world, 'Satu tanaman mati kekeringan');
      if (world.over) return;
    }
  }
  // Gagak yang kehabisan waktu memakan tanaman matang.
  for (let i = world.crows.length - 1; i >= 0; i -= 1) {
    const crow = world.crows[i];
    const p = world.plots[crow.plot];
    if (isRipe(p, world.day)) {
      world.plots[crow.plot] = newPlot();
      loseHeart(world, 'Gagak memakan tanaman matangmu');
      if (world.over) return;
    }
    world.crows.splice(i, 1);
  }
  // Ganggang tumbuh di petak kosong.
  for (const p of world.plots) {
    if (!p.crop && !p.algae && world.rng.chance(0.10 + world.day * 0.004)) p.algae = true;
  }
  world.day += 1;
  if (world.day > TOTAL_DAYS) {
    endGame(world, 'Musim selesai! 21 hari sudah berlalu.');
    return;
  }
  world.energy = START_ENERGY;
  world.can = CAN_MAX;
  world.crowIn = Math.max(8, 20 + world.rng.int(18) - world.day);
  world.dayTime = 0;
  rollWeather(world);
  refillOrders(world);
  assignBees(world);
  setMessage(world, 'Hari ke-' + world.day + ' — ' + seasonForDay(world.day).name + ', cuaca ' + world.weather + '.');
}

// ---------------------------------------------------------------------------
// Tick simulasi (fixed timestep 1/60).
// ---------------------------------------------------------------------------

// Gagak: timer kemunculan lalu timer makan. Kembalikan false bila permainan
// berakhir di tengah update (pemanggil harus berhenti).
function updateCrows(world, dt) {
  if (world.crows.length === 0) {
    world.crowIn -= dt;
    if (world.crowIn <= 0) {
      const ripe = ripeIndexes(world);
      if (ripe.length > 0) {
        const plot = ripe[world.rng.int(ripe.length)];
        world.crows.push({ plot, timer: 9 });
        setMessage(world, 'Gagak datang! Klik gagak itu sebelum ia memakan panenmu!');
      }
      world.crowIn = Math.max(8, 22 + world.rng.int(18) - world.day);
    }
    return true;
  }
  for (let i = world.crows.length - 1; i >= 0; i -= 1) {
    world.crows[i].timer -= dt;
    if (world.crows[i].timer <= 0) {
      const crow = world.crows[i];
      const p = world.plots[crow.plot];
      if (isRipe(p, world.day)) {
        world.plots[crow.plot] = newPlot();
        loseHeart(world, 'Gagak memakan tanaman matangmu');
      }
      world.crows.splice(i, 1);
      if (world.over) return false;
    }
  }
  return true;
}

// Hujan / badai: tetesan visual (deterministik, dari rng sim).
function spawnRain(world) {
  if ((world.weather === 'hujan' || world.weather === 'badai') && world.rng.chance(0.35)) {
    world.particles.push({
      x: 260 + world.rng.next() * 480, y: 90, vx: -12, vy: 260 + world.rng.next() * 80,
      color: '#9fd8ff', t: 0, life: 1.2, size: 2, rain: true,
    });
  }
}

// Partikel & teks melayang menua.
function ageFx(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const pt = world.particles[i];
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (!pt.rain) pt.vy += 60 * dt;
    if (pt.t >= pt.life) world.particles.splice(i, 1);
  }
  for (let i = world.floats.length - 1; i >= 0; i -= 1) {
    const f = world.floats[i];
    f.t += dt;
    f.y -= 22 * dt;
    if (f.t >= f.life) world.floats.splice(i, 1);
  }
  if (world.messageTime > 0) {
    world.messageTime -= dt;
    if (world.messageTime <= 0) world.message = '';
  }
}

export function stepWorld(world, dt) {
  world.time += dt;
  if (world.over || world.paused || !world.started) return;
  world.dayTime += dt;
  if (!updateCrows(world, dt)) return;
  spawnRain(world);
  ageFx(world, dt);
}

// ---------------------------------------------------------------------------
// Ringkasan state untuk snapshot determinisme.
// ---------------------------------------------------------------------------

function plotDigest(p) {
  return [p.crop, p.growth, p.watered ? 1 : 0, p.dryDays, p.wilted ? 1 : 0, p.algae ? 1 : 0, p.bee ? 1 : 0];
}

export function digestState(world) {
  const slim = {
    day: world.day,
    coins: world.coins,
    stars: world.stars,
    xp: world.xp,
    level: world.level,
    energy: world.energy,
    hearts: world.hearts,
    can: world.can,
    weather: world.weather,
    plots: world.plots.map((p) => plotDigest(p)),
    basket: world.basket,
    seeds: world.seeds,
    orders: world.orders,
    crows: world.crows.map((c) => [c.plot, Math.round(c.timer * 1000)]),
    over: world.over,
    won: world.won,
    stats: world.stats,
  };
  return JSON.stringify(slim);
}
