/* PETA JAKARTA (diringkas). Letak wilayah dan jalan mengikuti arah aslinya: atas = utara, kanan = timur.
   Skala dipadatkan supaya semua wilayah bisa dilewati angkot. Ubah nama, posisi, dan trayek di sini. */
'use strict';
var PETA = {
  /* jalan utara-selatan, dari barat ke timur; raya:1 = jalan besar 4 lajur */
  kolom: [
    { nama: 'Jl. Lingkar Barat', x: -455 }, { nama: 'Jl. Panjang', x: -325 }, { nama: 'Jl. S. Parman', x: -200 },
    { nama: 'Jl. Jend. Sudirman', utara: 'Jl. MH Thamrin', x: -65, raya: 1 }, { nama: 'Jl. HR Rasuna Said', utara: 'Jl. Gunung Sahari', x: 65 },
    { nama: 'Jl. Otto Iskandardinata', utara: 'Jl. Matraman Raya', x: 190 }, { nama: 'Jl. Raya Bogor', utara: 'Jl. Ahmad Yani', x: 325, raya: 1 }, { nama: 'Jl. Raya Cakung', x: 455 }
  ],
  /* jalan barat-timur, dari utara ke selatan */
  baris: [
    { nama: 'Jl. RE Martadinata', z: -320 }, { nama: 'Jl. Daan Mogot', timur: 'Jl. Letjen Suprapto', z: -190, raya: 1 },
    { nama: 'Jl. Kebon Sirih', timur: 'Jl. Pramuka', z: -65 }, { nama: 'Jl. Gatot Subroto', timur: 'Jl. MT Haryono', z: 65, raya: 1 },
    { nama: 'Jl. Kyai Maja', timur: 'Jl. Dewi Sartika', z: 195 }, { nama: 'Jl. TB Simatupang', z: 320, raya: 1 }
  ],
  wilayah: [
    ['Kamal Muara', 'Kapuk', 'Pluit', 'Kota Tua', 'Ancol', 'Sunter', 'Tanjung Priok', 'Cilincing'],
    ['Kalideres', 'Cengkareng', 'Grogol', 'Harmoni', 'Senen', 'Cempaka Putih', 'Kelapa Gading', 'Pulo Gadung'],
    ['Kembangan', 'Kebon Jeruk', 'Slipi', 'Tanah Abang', 'Cikini', 'Matraman', 'Rawamangun', 'Klender'],
    ['Meruya', 'Permata Hijau', 'Palmerah', 'Semanggi', 'Kuningan', 'Tebet', 'Cawang', 'Pondok Bambu'],
    ['Ciledug', 'Kebayoran Lama', 'Pondok Indah', 'Blok M', 'Mampang', 'Kalibata', 'Cililitan', 'Pondok Kelapa'],
    ['Bintaro', 'Lebak Bulus', 'Fatmawati', 'Cilandak', 'Ragunan', 'Pasar Minggu', 'Kampung Rambutan', 'Cibubur']
  ],
  /* bangunan khusus: blok [kolom, baris], sisi n/s/w/e */
  tanda: [
    { blok: [4, 1], sisi: 'n', f: 'pasar', nama: 'PASAR SENEN' }, { blok: [2, 1], sisi: 's', f: 'pasar', nama: 'PASAR TANAH ABANG' }, { blok: [5, 2], sisi: 'w', f: 'pasar', nama: 'PASAR JATINEGARA' },
    { blok: [4, 4], sisi: 's', f: 'pasar', nama: 'PASAR MINGGU' }, { blok: [3, 4], sisi: 'n', f: 'mal', nama: 'MAL BLOK M' }, { blok: [1, 3], sisi: 'e', f: 'mal', nama: 'MAL PONDOK INDAH' }, { blok: [5, 0], sisi: 's', f: 'mal', nama: 'MAL KELAPA GADING' },
    { blok: [0, 0], sisi: 's', f: 'masjid', nama: '' }, { blok: [2, 4], sisi: 'n', f: 'masjid', nama: '' }, { blok: [5, 3], sisi: 'n', f: 'masjid', nama: '' }, { blok: [6, 1], sisi: 'w', f: 'masjid', nama: '' }, { blok: [0, 3], sisi: 'n', f: 'masjid', nama: '' }, { blok: [4, 0], sisi: 's', f: 'masjid', nama: '' },
    { blok: [1, 1], sisi: 'n', f: 'minimart', nama: '' }, { blok: [4, 2], sisi: 's', f: 'minimart', nama: '' }, { blok: [6, 3], sisi: 'n', f: 'minimart', nama: '' }, { blok: [1, 4], sisi: 's', f: 'minimart', nama: '' }
  ],
  jenis: { '3,1': 'monas', '3,0': 'kotatua', '2,3': 'stadion' }
};
/* lingkaran berlawanan jarum jam (belok kiri terus): sudut barat-utara (a,b) ke timur-selatan (c,d), mulai di wilayah s */
function putaran(a, b, c, d, s) {
  var n = [], i; for (i = b; i <= d; i++) n.push([a, i]); for (i = a + 1; i <= c; i++) n.push([i, d]); for (i = d - 1; i >= b; i--) n.push([c, i]); for (i = c - 1; i > a; i--) n.push([i, b]);
  var k = 0; n.forEach(function (p, q) { if (PETA.wilayah[p[1]][p[0]] === s) k = q; }); k = (k + n.length - 1) % n.length; return n.slice(k).concat(n.slice(0, k));
}
var TRAYEK = [
  { nama: 'Kota Tua – Blok M', nodes: putaran(2, 0, 3, 4, 'Kota Tua') },
  { nama: 'Kalideres – Tanah Abang', nodes: putaran(0, 1, 3, 2, 'Kalideres') },
  { nama: 'Tanjung Priok – Senen', nodes: putaran(4, 0, 6, 1, 'Tanjung Priok') },
  { nama: 'Harmoni – Rawamangun', nodes: putaran(3, 1, 6, 2, 'Harmoni') },
  { nama: 'Pasar Minggu – Senen', nodes: putaran(4, 1, 5, 5, 'Pasar Minggu') },
  { nama: 'Lebak Bulus – Kebon Jeruk', nodes: putaran(0, 2, 1, 5, 'Lebak Bulus') },
  { nama: 'Kp. Rambutan – Pulo Gadung', nodes: putaran(6, 1, 7, 5, 'Kampung Rambutan') },
  { nama: 'Pluit – Fatmawati', nodes: putaran(1, 0, 2, 5, 'Pluit') },
  { nama: 'Cilincing – Klender', nodes: putaran(5, 0, 7, 2, 'Cilincing') },
  { nama: 'Ragunan – Semanggi', nodes: putaran(3, 3, 4, 5, 'Ragunan') },
  { nama: 'Ciledug – Pondok Kelapa', nodes: putaran(0, 3, 7, 4, 'Ciledug') },
  { nama: 'Keliling Jakarta', nodes: putaran(0, 0, 7, 5, 'Kamal Muara') }
];
TRAYEK.forEach(function (T, i) { T.no = (i < 9 ? '0' : '') + (i + 1); });

/* ---------- atlas tulisan: nama halte, jalan, gedung, papan trayek ---------- */
var Nama = {
  slot: {}, n: 0, W: 2048, H: 1024, w: 256, h: 48,
  GAYA: { halte: ['#12507a', '#ffffff'], arah: ['#0b6a3e', '#ffffff'], jalan: ['#0b5a35', '#ffffff'], led: ['#0c0f10', '#ffb13d'], gedung: ['#7a1f1b', '#fff3da'], mal: ['#1b3b6f', '#ffffff'], putih: ['#f1eee4', '#20303a'] },
  buat: function () {
    var c = Nama.cv = document.createElement('canvas'); c.width = Nama.W; c.height = Nama.H; Nama.g = c.getContext('2d'); Nama.g.fillStyle = '#555'; Nama.g.fillRect(0, 0, Nama.W, Nama.H); var t = Nama.tulis;
    PETA.wilayah.forEach(function (r) { r.forEach(function (a) { t(a, 'halte'); t(a, 'arah'); }); }); PETA.kolom.concat(PETA.baris).forEach(function (k) { [k.nama, k.utara, k.timur].forEach(function (n) { if (n) t(n, 'jalan'); }); });
    TRAYEK.forEach(function (T) { t(T.no + '  ' + T.nama, 'led'); t('Terminal ' + PETA.wilayah[T.nodes[1][1]][T.nodes[1][0]], 'gedung'); }); PETA.tanda.forEach(function (k) { if (k.nama) t(k.nama, k.f === 'mal' ? 'mal' : 'gedung'); }); ['MUSEUM SEJARAH', 'STADION UTAMA', 'MONUMEN NASIONAL'].forEach(function (n) { t(n, 'putih'); }); ['^', '<', '>'].forEach(function (n) { t(n, 'panah'); });
    Nama.tex = G.texImg(c, { clamp: 1, aniso: 8 }); Nama.cv = null;
  },
  tulis: function (s, gy) {
    var k = gy + ':' + s; if (Nama.slot[k]) return Nama.slot[k]; if (!Nama.cv) return [0, 0, 4, 4]; var n = Nama.n++, x = n % 8 * Nama.w, y = Math.floor(n / 8) * Nama.h, g = Nama.g, G0 = Nama.GAYA[gy] || Nama.GAYA.arah; g.fillStyle = G0[0]; g.fillRect(x, y, Nama.w, Nama.h); g.fillStyle = g.strokeStyle = G0[1];
    if (gy === 'panah') { g.save(); g.translate(x + 24, y + 24); g.rotate(s === '<' ? -1.571 : s === '>' ? 1.571 : 0); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 15); g.lineTo(0, -14); g.moveTo(-10, -4); g.lineTo(0, -15); g.lineTo(10, -4); g.stroke(); g.restore(); return Nama.slot[k] = [x + 2, y + 2, 44, 44]; }
    var f = 32; do { g.font = '800 ' + f + 'px Fira, sans-serif'; f--; } while (g.measureText(s).width > Nama.w - 20 && f > 12); g.textBaseline = 'middle'; g.textAlign = gy === 'arah' ? 'left' : 'center'; g.fillText(s, gy === 'arah' ? x + 10 : x + Nama.w / 2, y + Nama.h / 2 + 2); return Nama.slot[k] = [x + 1, y + 1, Nama.w - 2, Nama.h - 2];
  }
};
