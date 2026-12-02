// Taman Apung Pelangi — audio.js
// Suara synth WebAudio (tanpa file suara). Semua bunyi pendek dan aman
// dipanggil sebelum AudioContext ada: resume() hanya dari gestur pengguna.
export function createAudio(world) {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (world.muted || !ensure() || !ctx || ctx.state === 'suspended') return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Audio tidak pernah boleh mematikan game.
    }
  }

  return {
    resume() {
      if (ensure() && ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    plant() { tone(420, 0.12, 'triangle', 0.5, 300); },
    splash() { tone(900, 0.18, 'sine', 0.4, 240); tone(1400, 0.1, 'sine', 0.2, 700); },
    harvest() { tone(660, 0.1, 'triangle', 0.5); setTimeout(() => tone(880, 0.14, 'triangle', 0.5), 70); },
    hoe() { tone(180, 0.1, 'square', 0.25, 120); },
    coin() { tone(990, 0.09, 'sine', 0.5); setTimeout(() => tone(1320, 0.16, 'sine', 0.5), 80); },
    shoo() { tone(700, 0.12, 'sawtooth', 0.3, 180); },
    endDay() { tone(523, 0.12, 'triangle', 0.4); setTimeout(() => tone(392, 0.2, 'triangle', 0.4), 110); },
  };
}
