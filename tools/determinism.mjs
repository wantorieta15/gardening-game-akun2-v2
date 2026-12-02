// Determinism proof untuk Taman Apung Pelangi: jalankan skrip berkebun yang
// sama dua kali (seed sama, aksi sama, langkah fixed 1/60) dan bandingkan
// digest state bit demi bit. Seed berbeda harus memberi hasil berbeda.
import { createHash } from 'node:crypto';
import { STEP } from '../game/src/config.js';
import {
  applyTool, buySeed, createWorld, deliverOrder, digestState, endDay,
  plantSeed, sellAll, stepWorld, waterPlot,
} from '../game/src/world.js';

function runScripted(seed) {
  const world = createWorld(seed);
  world.started = true;
  const lines = [];
  for (let day = 1; day <= 12; day += 1) {
    world.selectedSeed = 'wortel';
    for (let i = 0; i < 6; i += 1) plantSeed(world, i);
    world.selectedSeed = 'tomat';
    for (let i = 6; i < 12; i += 1) plantSeed(world, i);
    for (let i = 0; i < 12; i += 1) waterPlot(world, i);
    for (let s = 0; s < 10 / STEP; s += 1) stepWorld(world, STEP);
    world.tool = 'harvest';
    for (let i = 0; i < 12; i += 1) applyTool(world, i);
    if (day === 4) buySeed(world, 'labu');
    if (day === 5) {
      world.selectedSeed = 'labu';
      plantSeed(world, 12);
      plantSeed(world, 13);
    }
    if (day === 8) sellAll(world);
    if (day === 9) deliverOrder(world, 0);
    endDay(world);
    lines.push(digestState(world));
  }
  return lines.join('\n');
}

const a = runScripted(1);
const b = runScripted(1);
const c = runScripted(2);
const hash = (s) => createHash('sha256').update(s).digest('hex');
console.log('run1 sha256:', hash(a));
console.log('run2 sha256:', hash(b));
console.log('identical:', a === b);
console.log('different seed differs:', hash(a) !== hash(c));
console.log('final state run1:', a.split('\n').at(-1).slice(0, 220));
if (a !== b) process.exit(1);
