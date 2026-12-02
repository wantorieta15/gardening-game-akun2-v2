// Taman Apung Pelangi — input.js
// Mouse + keyboard memanggil aksi dunia yang sama. Koordinat mouse diskalakan
// dari ukuran CSS canvas ke ukuran logis 1280x800.
import { CROPS, CROP_LIST, plotRect } from './config.js';
import { raftBob } from './world.js';
import {
  applyTool, buySeed, deliverOrder, endDay, refillCan, sellAll, shooCrow,
} from './world.js';
import { hitTest } from './render.js';

export function attachInput(canvas, world, audio) {
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 800,
    };
  }

  function startIfNeeded() {
    if (!world.started) {
      world.started = true;
      audio.resume();
      return true;
    }
    return false;
  }

  canvas.addEventListener('mousemove', (e) => {
    world.mouse = toLogical(e);
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (!world.started || world.over || world.paused) return;
    const p = toLogical(e);
    const hit = hitTest(world, p.x, p.y);
    if (hit && hit.type === 'plot') {
      const before = world.tool;
      world.tool = 'water';
      if (applyTool(world, hit.index)) audio.splash();
      world.tool = before;
    }
  });

  canvas.addEventListener('click', (e) => {
    if (startIfNeeded()) return;
    if (world.over) return;
    const p = toLogical(e);
    // Gagak dulu: klik gagak = usir.
    for (let i = 0; i < world.crows.length; i += 1) {
      if (crowHit(world, p.x, p.y, world.crows[i].plot)) {
        if (shooCrow(world, i)) audio.shoo();
        return;
      }
    }
    const hit = hitTest(world, p.x, p.y);
    if (!hit) return;
    if (hit.type === 'plot') {
      if (applyTool(world, hit.index)) {
        if (world.tool === 'plant') audio.plant();
        else if (world.tool === 'water') audio.splash();
        else if (world.tool === 'harvest') audio.harvest();
        else audio.hoe();
      }
    } else if (hit.type === 'seed') {
      const crop = CROPS[hit.id];
      if (crop.level > world.level) return;
      if (world.selectedSeed === hit.id) {
        if (buySeed(world, hit.id)) audio.coin();
      } else {
        world.selectedSeed = hit.id;
        world.tool = 'plant';
      }
    } else if (hit.type === 'order') {
      if (deliverOrder(world, hit.slot)) audio.coin();
    } else if (hit.type === 'lake') {
      if (refillCan(world)) audio.splash();
    } else if (hit.type === 'button') {
      handleButton(world, audio, hit.id);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !world.started) { startIfNeeded(); return; }
    if (!world.started) return;
    const k = e.key.toLowerCase();
    if (k === 'r') { world.__restart = true; return; }
    if (world.over) return;
    if (k === ' ') { e.preventDefault(); endDay(world); audio.endDay(); return; }
    if (k === 'q') { world.tool = 'plant'; return; }
    if (k === 'w') { world.tool = 'water'; return; }
    if (k === 'e') { world.tool = 'harvest'; return; }
    if (k === 'x') { world.tool = 'hoe'; return; }
    if (k === 'f') { if (refillCan(world)) audio.splash(); return; }
    if (k === 'j') { if (sellAll(world) > 0) audio.coin(); return; }
    if (k === 'm') { world.muted = !world.muted; return; }
    if (k === 'p') { world.paused = !world.paused; return; }
    const idx = CROP_LIST.findIndex((id) => CROPS[id].key === k);
    if (idx >= 0) {
      const crop = CROPS[CROP_LIST[idx]];
      if (crop.level <= world.level) {
        world.selectedSeed = CROP_LIST[idx];
        world.tool = 'plant';
      }
    }
  });
}

function crowHit(world, x, y, plotIndex) {
  const r = plotRect(plotIndex);
  const top = r.y + raftBob(world, r.raft) - 34;
  return x >= r.x - 10 && x <= r.x + r.w + 10 && y >= top && y <= r.y + r.h + 6;
}

function handleButton(world, audio, id) {
  if (id === 'toolPlant') world.tool = 'plant';
  else if (id === 'toolWater') world.tool = 'water';
  else if (id === 'toolHarvest') world.tool = 'harvest';
  else if (id === 'toolHoe') world.tool = 'hoe';
  else if (id === 'sell') { if (sellAll(world) > 0) audio.coin(); }
  else if (id === 'endDay') { endDay(world); audio.endDay(); }
  else if (id === 'mute') world.muted = !world.muted;
  else if (id === 'restart') world.__restart = true;
  else if (id === 'refill') { if (refillCan(world)) audio.splash(); }
}
