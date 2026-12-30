# AngkotVir

Game 3D narik angkot keliling Jakarta untuk Android 5.0 ke atas. Mesin 3D, kota, kendaraan, karakter, dan suaranya dibuat sendiri, tanpa library luar dan tanpa aset berbayar.

- 12 trayek yang melewati 48 wilayah Jakarta dan sekitarnya, dari Kamal Muara sampai Cibubur
- Penumpang naik dan turun dengan animasi: tap kartu, melangkah masuk, duduk, berdiri, turun ke trotoar
- Waktu jalan sendiri: pagi, siang, sore, matahari terbenam, lalu bulan dan bintang
- Awan bergerak, pantulan matahari di jalan dan kaca, pohon bergoyang kena angin

Petanya **diringkas**. Nama wilayah, nama jalan utama, dan arahnya mengikuti Jakarta asli, tetapi jaraknya dipadatkan dan jalan kecil tidak ada.

## Build APK lewat GitHub

**Kalau isi proyek ini sudah ada di repo**: setiap *push* ke `main` langsung membuat APK. Buka tab *Actions*, tunggu centang hijau, lalu ambil `AngkotVir.apk` di bagian *Releases*. File `.aab` untuk Play Store ada di tempat yang sama.

**Kalau hanya punya `AngkotVir.zip` dan pakai HP**

1. Di repo, pilih *Add file > Upload files* dan unggah `AngkotVir.zip`.
2. Pilih *Add file > Create new file*, beri nama `.github/workflows/build.yml`, tempel isi di bawah, lalu *Commit*.

```yaml
name: Build APK
on: [push, workflow_dispatch]
permissions:
  contents: write
jobs:
  apk:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v6
      - run: |
          unzip -q AngkotVir.zip -d p
          cd p/AngkotVir
          export JAVA_HOME=$JAVA_HOME_17_X64
          sh gradlew assembleRelease --no-daemon
          cp app/build/outputs/apk/release/app-release.apk ../../AngkotVir.apk
      - run: gh release create v2.0.${{ github.run_number }} AngkotVir.apk --title "AngkotVir"
        env:
          GH_TOKEN: ${{ github.token }}
```

3. Buka tab *Actions* dan tunggu sampai centang hijau. APK ada di bagian *Releases*.

## Kontrol

| Tombol | Fungsi |
| --- | --- |
| Setir / panah | Belok (pilih di menu) |
| Gas, Rem | Jalan, berhenti |
| D / R | Maju / mundur, ganti saat berhenti |
| Klakson, kamera, jeda | Tiga kamera: belakang, kabin, atas. Geser layar untuk melihat sekeliling |
| Peta kecil | Ketuk untuk membuka peta Jakarta |

Di browser komputer: panah atau WASD, `H` klakson, `C` kamera, `R` gigi, `Esc` jeda.

## Aturan main

- Berhenti di kotak halte dekat trotoar. Tunggu sampai semua penumpang duduk, baru jalan.
- Kamu dibayar per kilometer trayek, ditambah bonus kecil per penumpang.
- Denda: ngebut (50 km/jam jalan raya, 30 km/jam kampung), terobos lampu merah, menabrak.
- Rating turun kalau polisi tidur dihantam di atas 25 km/jam, rem mendadak, atau halte terlewat.

## Mengubah game

Semua ada di `app/src/main/assets/www/`.

| Mau ubah | Buka |
| --- | --- |
| Tarif, denda, batas kecepatan, jumlah kendaraan dan orang | `js/game.js`, bagian `CFG` |
| Trayek, nama jalan, nama wilayah, letak pasar dan mal | `js/peta.js` |
| Letak rumah, warung, pohon, lampu, papan iklan, polisi tidur | `js/world.js` |
| Lama satu hari (12 menit) dan jam mulai | `js/render.js`, bagian `JAM` |
| Warna langit tiap jam | `js/render.js`, bagian `LANGIT` |
| Gerak penumpang naik dan turun | `js/anim.js` |
| Gambar papan iklan dan papan nama | `data/t_papan.webp` |
| Livery angkot | `data/v_angkot.webp` |
| Nama aplikasi, ikon | `app/src/main/res/` |

Folder `tools/` berisi generator Python untuk karakter, kendaraan, dan tekstur (butuh numpy, scipy, scikit-image, Pillow, dan g++). Tidak dipakai saat build APK.

```
cd tools
g++ -O2 -shared -fPIC -o qem.so qem.cpp
python3 people.py ../app/src/main/assets/www/data
python3 vehicles.py ../app/src/main/assets/www/data
python3 textures.py ../app/src/main/assets/www/data
```

## Sebelum masuk Play Store

`app/kunci-tes.p12` adalah kunci tes yang terbuka untuk umum, cukup untuk dipasang sendiri. Untuk rilis, buat kunci sendiri dan simpan di *Settings > Secrets and variables > Actions*: `KEYSTORE_BASE64` (isi file .p12 dalam base64), `KEYSTORE_PASSWORD`, `KEY_ALIAS`. Ganti juga `applicationId` di `app/build.gradle`.

Nomor trayek, merek di papan iklan, dan livery di game ini fiktif, tidak terkait operator angkutan mana pun. Jangan pakai logo atau livery resmi operator tanpa izin mereka.

Font: Fira Sans (SIL Open Font License).
