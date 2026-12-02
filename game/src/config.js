// Taman Apung Pelangi — config.js
// Semua konstanta permainan. Satu-satunya sumber acak adalah RNG ber-seed
// di random.js; tidak ada Math.random / Date.now di jalur simulasi.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const TOTAL_DAYS = 21;
export const START_COINS = 40;
export const START_ENERGY = 50;
export const MAX_HEARTS = 3;
export const CAN_MAX = 12;
export const TARGET_COINS = 500;

export const SEASONS = [
  { id: 'semi', name: 'Semi Langit', days: [1, 5], sky: ['#ffe9c9', '#cfe8ff', '#a8c8f0'], ground: '#7ec850' },
  { id: 'panas', name: 'Panas Terik', days: [6, 10], sky: ['#fff3b0', '#ffd97a', '#ffb347'], ground: '#e8b64c' },
  { id: 'gugur', name: 'Gugur Daun', days: [11, 15], sky: ['#ffd9a0', '#f7a85c', '#d97b4f'], ground: '#d98a3d' },
  { id: 'salju', name: 'Salju Ringan', days: [16, 21], sky: ['#eef4ff', '#cfdefc', '#aebfee'], ground: '#dfe9f5' },
];

export function seasonForDay(day) {
  for (const s of SEASONS) {
    if (day >= s.days[0] && day <= s.days[1]) return s;
  }
  return SEASONS[SEASONS.length - 1];
}

export const WEATHERS = {
  cerah: { name: 'Cerah', icon: '☀', rain: false, storm: false },
  hujan: { name: 'Hujan', icon: '🌧', rain: true, storm: false },
  badai: { name: 'Badai', icon: '⛈', rain: true, storm: true },
};

// Tanaman: days = hari tumbuh bila disiram tiap hari; fav = musim favorit
// (tumbuh 1 hari lebih cepat + harga jual +25%).
export const CROPS = {
  wortel: { id: 'wortel', name: 'Wortel Awan', short: 'Wortel', days: 2, seedPrice: 4, sell: 9, fav: 'semi', level: 1, leaf: '#ff9d4d', fruit: '#ff7a1a', flower: null, key: '1' },
  tomat: { id: 'tomat', name: 'Tomat Pelangi', short: 'Tomat', days: 3, seedPrice: 6, sell: 14, fav: 'panas', level: 1, leaf: '#3fae4a', fruit: '#ff4757', flower: null, key: '2' },
  labu: { id: 'labu', name: 'Labu Bulan', short: 'Labu', days: 4, seedPrice: 10, sell: 22, fav: 'gugur', level: 2, leaf: '#2f9e44', fruit: '#ffc93c', flower: null, key: '3' },
  cabai: { id: 'cabai', name: 'Cabai Petir', short: 'Cabai', days: 3, seedPrice: 9, sell: 20, fav: 'panas', level: 2, leaf: '#2f9e44', fruit: '#ff3838', flower: null, key: '4' },
  stroberi: { id: 'stroberi', name: 'Stroberi Bintang', short: 'Stroberi', days: 4, seedPrice: 12, sell: 26, fav: 'semi', level: 3, leaf: '#3fae4a', fruit: '#ff6b9d', flower: null, key: '5' },
  madu: { id: 'madu', name: 'Bunga Madu', short: 'B. Madu', days: 2, seedPrice: 8, sell: 12, fav: 'semi', level: 4, leaf: '#3fae4a', fruit: '#ffd93c', flower: '#ffd93c', key: '6' },
};
export const CROP_LIST = ['wortel', 'tomat', 'labu', 'cabai', 'stroberi', 'madu'];

export const LEVEL_XP = [0, 40, 100, 180, 300];
export const XP = { plant: 2, water: 1, harvest: 4, deliver: 10, shoo: 3, clear: 2 };

export const CUSTOMERS = [
  { id: 'mawar', name: 'Nenek Mawar', color: '#e26d9d', face: '👵' },
  { id: 'bima', name: 'Koki Bima', color: '#4a90d9', face: '👨‍🍳' },
  { id: 'pipit', name: 'Pipit Kecil', color: '#f2a541', face: '🧒' },
];

// Geometri rakit: 2 rakit, masing-masing 6 kolom x 2 baris petak.
export const PLOT = 66;
export const PLOT_GAP = 10;
export const RAFTS = [
  { x: 268, y: 96, cols: 6, rows: 2, phase: 0.0 },
  { x: 268, y: 296, cols: 6, rows: 2, phase: 1.7 },
];
export function plotRect(index) {
  const per = 12;
  const raft = RAFTS[Math.floor(index / per)];
  const local = index % per;
  const col = local % raft.cols;
  const row = Math.floor(local / raft.cols);
  return {
    x: raft.x + 14 + col * (PLOT + PLOT_GAP),
    y: raft.y + 14 + row * (PLOT + PLOT_GAP),
    w: PLOT,
    h: PLOT,
    raft: Math.floor(index / per),
  };
}
export const PLOT_COUNT = 24;
