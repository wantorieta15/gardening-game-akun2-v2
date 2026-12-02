// Taman Apung Pelangi — main.js
// Loop utama: fixed timestep 1/60 untuk simulasi; render tiap frame.
// ?shot=start|plant|harvest|end&seed=N memanggungkan adegan deterministik
// untuk screenshot (dipakai tools screenshot, tanpa interaksi).
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || '1');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;
const shot = params.get('shot');

const world = createWorld(seed);
const audio = createAudio(world);
attachInput(canvas, world, audio);

if (shot) {
  stageShot(shot, world);
  world.started = true;
  if (shot === 'end') world.over = true;
  render(ctx, world);
  announce();
} else {
  let last = 0;
  let acc = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    if (!last) last = t;
    let dt = (t - last) / 1000;
    last = t;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    while (acc >= STEP) {
      if (world.__restart) {
        const muted = world.muted;
        resetWorld(world, world.seed);
        world.muted = muted;
        world.__restart = false;
      }
      stepWorld(world, STEP);
      acc -= STEP;
    }
    render(ctx, world);
    announce();
  }
  requestAnimationFrame(frame);
}

function announce() {
  if (!statusEl) return;
  const s = world.over
    ? 'Permainan selesai. Skor akhir ' + world.coins + ' koin.'
    : 'Hari ' + world.day + ' dari 21. Skor ' + world.coins + ' koin, ' + world.stars + ' bintang, ' + world.hearts + ' hati.';
  if (statusEl.textContent !== s) statusEl.textContent = s;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();
