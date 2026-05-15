# Score App

Score App adalah aplikasi web untuk mencatat skor permainan meja atau permainan ronde bersama beberapa pemain. Aplikasi ini dibuat dengan React, Vite, TypeScript, Bun, dan tooling Oxc agar ringan untuk dipakai harian sekaligus cepat divalidasi saat pengembangan.

## Fitur

- Manajemen pemain dengan nama dan warna pemain.
- Validasi nama pemain agar tidak kosong dan tidak duplikat.
- Membuat permainan baru dengan minimal 2 pemain.
- Mendukung beberapa permainan aktif dalam tab terpisah.
- Tabel skor per ronde dengan total skor otomatis.
- Keypad virtual untuk input angka, angka negatif, desimal, hapus, maju, dan mundur antar sel.
- Penambahan ronde manual atau otomatis ketika input mencapai sel terakhir.
- Ranking live berdasarkan total skor tertinggi.
- Panel pemimpin sementara pada permainan aktif.
- Pengaturan skala tabel skor dari 70% sampai 160%.
- Tombol untuk menampilkan atau menyembunyikan ranking.
- Arsip permainan selesai lengkap dengan waktu selesai dan pemenang.
- Resume permainan dari arsip sebagai permainan lanjutan.
- Data disimpan di `localStorage`, sehingga pemain, permainan aktif, riwayat, dan tab terakhir tetap tersedia setelah browser dibuka ulang.
- Kompatibel dengan sebagian data lama melalui normalisasi key Indonesia dan Inggris di layer storage.

## Stack

- Runtime dan package manager: Bun
- Frontend: React 19
- Build tool: Vite
- Bahasa: TypeScript
- Icon: lucide-react
- Type checker: tsgo
- Linter: oxlint
- Formatter: oxfmt
- Test runner: bun test

## Persyaratan

Pastikan Bun sudah terpasang.

```bash
bun --version
```

Jika belum tersedia, instal Bun dari dokumentasi resmi Bun.

## Instalasi

```bash
bun install
```

## Menjalankan Aplikasi

Jalankan server development:

```bash
bun run dev
```

Secara default Vite akan berjalan di host `127.0.0.1`. Buka URL yang ditampilkan di terminal, biasanya:

```text
http://127.0.0.1:5173
```

## Build Produksi

Buat build produksi:

```bash
bun run build
```

Hasil build akan dibuat di folder `dist/`.

Untuk melihat hasil build secara lokal:

```bash
bun run preview
```

## Testing dan Quality Gate

Project ini memakai kebijakan zero warnings. Semua warning dan error dari lint, format, dan type-check harus diselesaikan sebelum task dianggap selesai.

Cek cepat saat iterasi:

```bash
bun run check:fast
```

Cek penuh sebelum commit atau push:

```bash
bun run check
```

Perbaikan otomatis lint dan format:

```bash
bun run fix
```

Menjalankan test:

```bash
bun test
```

Perintah detail yang tersedia:

```bash
bun run typecheck
bun run lint
bun run fmt:check
bun run fmt
```

## Cara Pakai

1. Buka dashboard.
2. Tambahkan pemain lewat panel manajemen pemain.
3. Buat permainan baru dan pilih minimal 2 pemain.
4. Buka tab permainan aktif.
5. Klik sel skor untuk membuka keypad virtual.
6. Masukkan skor per pemain dan per ronde.
7. Gunakan tombol panah untuk berpindah antar sel.
8. Tambahkan ronde jika diperlukan.
9. Pantau ranking dan pemimpin sementara.
10. Klik `Selesaikan` untuk mengarsipkan permainan.

## Perhitungan Skor

Setiap nilai skor disimpan sebagai string input dan dihitung dengan `Number.parseFloat`. Nilai kosong atau tanda minus tanpa angka akan dinormalisasi menjadi `0` saat keypad ditutup atau saat berpindah sel.

Ranking dihitung dari total skor setiap pemain di seluruh ronde. Pemain dengan total tertinggi berada di posisi teratas. Jika skor tertinggi seri, nama pemenang digabung saat permainan diarsipkan.

## Persistensi Data

Data aplikasi disimpan di browser menggunakan `localStorage`. Data yang disimpan meliputi:

- daftar pemain;
- permainan aktif;
- riwayat permainan selesai;
- tab terakhir yang aktif.

Karena penyimpanan berada di browser, data tidak otomatis tersinkronisasi antar perangkat atau antar browser.

## Struktur Project

```text
scoreapp/
├─ index.html
├─ package.json
├─ vite.config.ts
├─ tsconfig.json
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ styles.css
│  ├─ types.ts
│  ├─ components/
│  │  ├─ AppHeader.tsx
│  │  ├─ Dashboard.tsx
│  │  ├─ GamePanel.tsx
│  │  ├─ HistoryPanel.tsx
│  │  ├─ NewGameForm.tsx
│  │  ├─ PlayerManager.tsx
│  │  ├─ RankingPanel.tsx
│  │  ├─ ScoreTable.tsx
│  │  ├─ Tabs.tsx
│  │  └─ VirtualKeypad.tsx
│  └─ lib/
│     ├─ constants.ts
│     ├─ id.ts
│     ├─ score.ts
│     ├─ score.test.ts
│     └─ storage.ts
└─ scripts/
   └─ bench.sh
```

## Modul Penting

- `src/App.tsx`: state utama aplikasi, handler pemain, permainan, tab, keypad, dan arsip.
- `src/components/Dashboard.tsx`: layar dashboard untuk pemain, pembuatan permainan, dan riwayat.
- `src/components/GamePanel.tsx`: layar permainan aktif berisi ringkasan, tabel skor, ranking, dan aksi permainan.
- `src/components/VirtualKeypad.tsx`: keypad angka untuk input skor cepat.
- `src/lib/score.ts`: logika pembuatan permainan, total skor, ranking, pemenang, navigasi sel, update skor, dan penambahan ronde.
- `src/lib/storage.ts`: baca/tulis `localStorage` dan normalisasi data lama.
- `src/lib/score.test.ts`: test unit untuk helper skor.

## Git Remote

Repository ini dipush ke:

```text
git@github.com:dwirx/scoreapp.git
```

Branch utama:

```text
main
```
