# Taman Apung Pelangi — Best Gardening Game

[![Best Gardening Game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Player wantorieta15](https://make.fun/badge/player/wantorieta15.svg)](https://make.fun/u/wantorieta15)
[![Built with Muse](https://make.fun/badge/built-with-muse.svg)](https://muse.ai)

**Taman Apung Pelangi** adalah game berkebun 2D original yang dimainkan di
browser desktop dengan keyboard dan mouse, tanpa perlu jaringan. Bukan kebun
di tanah — kebunmu mengapung di atas danau langit: dua rakit kayu yang
bergoyang di atas air, dijaga tukang kebun Walta dengan ember siramnya.
Selama 21 hari dan empat musim langit (Semi, Panas, Gugur, Salju), kamu
menanam, menyiram, memanen, lalu mengantar pesanan tiga pelanggan di dermaga
untuk koin dan bintang.

## Yang membuatnya beda

- **Rakit apung, bukan bedeng tanah** — petak-petak mengapung dan bergoyang
  di atas danau; ember diisi ulang gratis dari danau (klik danau / F).
- **Pesanan pelanggan** — Nenek Mawar, Koki Bima, dan Pipit Kecil memesan
  hasil panen tertentu; antar dari keranjang untuk koin bonus + 1 bintang.
- **Lebah penyerbuk** — Bunga Madu yang mekar memanggil lebah; lebah
  menyerbuki tanaman tetangga sehingga panennya berlipat.
- **Cuaca harian** — hujan menyiram semua tanaman gratis, badai merusak
  tanaman; gagak datang mencuri panen matang (klik untuk mengusir).
- **Musim favorit** — tiap tanaman tumbuh lebih cepat dan laku lebih mahal
  di musim favoritnya; kalender 21 hari terlihat di layar.

## Cara main

- **Klik petak kosong** untuk menanam benih yang dipilih; **klik tanaman
  kering** untuk menyiram; **klik tanaman matang** untuk memanen.
- **Tombol 1–6**: pilih benih (Wortel Awan, Tomat Pelangi, Labu Bulan,
  Cabai Petir, Stroberi Bintang, Bunga Madu). **Q / W / E / X**: alat
  Tanam / Siram / Panen / Cangkul. **Klik kanan** petak = siram cepat.
- **Klik kartu benih dua kali** (atau beli lewat toko) untuk membeli benih;
  **J** menjual seluruh isi keranjang; klik kartu pesanan untuk mengantar.
- **Spasi** atau tombol **Akhiri Hari**: tutup hari — tanaman yang disiram
  tumbuh, ganggang bisa tumbuh di petak kosong, pesanan baru datang.
- **F**: isi ember dari danau. **M**: bisu / bunyi. **P**: jeda. **R**:
  mulai ulang. Energi 50/hari; tiap aksi memakai energi.
- Tanaman yang dua hari tidak disiram akan layu lalu mati (hati −1);
  gagak yang tidak diusir memakan panen matang (hati −1). Hati habis
  berarti permainan berakhir.

## Aturan menang

Kumpulkan **500 koin** dalam 21 hari untuk ★★★. Skor akhir = koin +
bintang pesanan × 40 + panen × 3 + level × 15. Level naik dari XP
(menanam, menyiram, memanen, mengantar) dan membuka benih baru: Labu Bulan
dan Cabai Petir (Lv 2), Stroberi Bintang (Lv 3), Bunga Madu (Lv 4).

## Struktur kode

- `game/src/config.js` — tanaman, musim, cuaca, pelanggan, geometri rakit
- `game/src/random.js` — RNG ber-seed (mulberry32), satu-satunya sumber acak
- `game/src/world.js` — state dan aturan simulasi (deterministik, fixed timestep)
- `game/src/render.js` — menggambar langit, danau, rakit, tukang kebun, HUD, kalender
- `game/src/input.js` — mouse + keyboard ke aksi yang sama
- `game/src/audio.js` — suara synth WebAudio, tanpa file suara
- `game/src/shots.js` — adegan screenshot deterministik (`?shot=`)
- `game/src/main.js` — loop utama fixed timestep 1/60

## Screenshot deterministik

Buka `game/index.html` dengan `?shot=start|plant|harvest|end&seed=1` untuk
melihat empat adegan yang sama persis setiap kali dibuka.

## Determinisme

Simulasi memakai RNG ber-seed tetap dan fixed timestep 1/60 detik; tidak ada
`Math.random()`, `Date.now()`, atau `performance.now()` di jalur simulasi.
Dua run berskrip yang sama menghasilkan state yang identik bit demi bit —
lihat `tools/determinism.mjs`:

```sh
node tools/determinism.mjs
```

## Lisensi

MIT — lihat `LICENSE`.
