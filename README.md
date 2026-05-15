# Score App

Score App adalah aplikasi pencatat skor kartu dan badminton dengan mode lokal dan mode realtime. Mode lokal menyimpan data di browser memakai `localStorage`; mode realtime memakai Cloudflare Worker, Durable Objects, dan WebSocket agar skor yang dibuka di beberapa HP tetap sama.

Production:

```text
https://score.4han.my.id
```

## Fitur Utama

- Mode hitungan kartu untuk banyak pemain dan banyak ronde.
- Mode skor badminton untuk 2 pemain, best of 3, deuce, dan batas skor 30.
- Ranking live untuk permainan aktif dan ranking keseluruhan.
- Keypad virtual untuk input skor cepat di mobile.
- UI responsive untuk mobile portrait dan landscape.
- Room realtime per match dengan link seperti `/r/ABC123`.
- Semua orang yang punya link room realtime bisa mengubah skor.
- Super admin di `/admin` untuk melihat room realtime, membuka room, menghapus room tertentu, dan clear database room yang tercatat.
- Deployment full-stack di Cloudflare Worker dengan static assets dari folder `dist`.

## Stack

- Runtime dan package manager: Bun
- Frontend: React 19
- Build tool: Vite
- Bahasa: TypeScript
- UI icons: lucide-react
- Backend production: Cloudflare Workers
- Realtime state: Cloudflare Durable Objects
- Transport realtime: WebSocket
- Type checker: tsgo
- Linter: oxlint
- Formatter: oxfmt
- Test runner: bun test

## Quick Start

Install dependency:

```bash
bun install
```

Jalankan dev server frontend:

```bash
bun run dev
```

URL lokal default:

```text
http://127.0.0.1:5173
```

Catatan: saat dibuka dari localhost, tombol realtime memakai production API `https://score.4han.my.id` supaya pembuatan room realtime tetap bekerja tanpa menjalankan Worker lokal.

## Perintah Penting

Cek cepat:

```bash
bun run check:fast
```

Cek penuh sebelum selesai:

```bash
bun run check
```

Test:

```bash
bun test
```

Build:

```bash
bun run build
```

Deploy dry-run ke Cloudflare:

```bash
bun run deploy:dry-run
```

Deploy production:

```bash
bun run deploy
```

## Cara Pakai

1. Buka dashboard.
2. Tambahkan pemain.
3. Pilih mode `Hitungan kartu` atau `Skor badminton`.
4. Untuk game lokal, klik tombol lokal.
5. Untuk game realtime, klik tombol realtime.
6. Bagikan link room `/r/<roomId>` ke HP lain.
7. Setiap perubahan skor di satu device akan dikirim ke Durable Object room dan dibroadcast ke device lain lewat WebSocket.

## Super Admin

Halaman admin:

```text
https://score.4han.my.id/admin
```

Fungsi admin:

- login sebagai super admin;
- melihat daftar room realtime yang tercatat;
- membuka room;
- menghapus satu room;
- clear semua room realtime yang tercatat di index admin.

Password admin tidak ditulis di frontend atau dokumentasi. Backend membandingkan hash `ADMIN_PASSWORD_HASH`, dan sesi login memakai cookie HttpOnly yang ditandatangani dengan secret `ADMIN_SESSION_SECRET`.

## Cloudflare

Konfigurasi Cloudflare ada di:

```text
wrangler.jsonc
```

Resource utama:

- Worker: `scoreapp-realtime`
- Custom domain: `score.4han.my.id`
- Durable Object `ScoreRoom`: state satu room/match.
- Durable Object `RoomIndex`: daftar room untuk admin.
- Static assets: folder `dist`.

Environment/secret penting:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`
- `ADMIN_SESSION_SECRET`

`ADMIN_SESSION_SECRET` harus disimpan sebagai Cloudflare secret, bukan nilai plaintext di repo.

## Struktur Project

```text
scoreapp/
├─ docs/
│  ├─ admin.md
│  ├─ architecture.md
│  └─ deployment.md
├─ src/
│  ├─ components/
│  │  ├─ AdminPanel.tsx
│  │  ├─ BadmintonPanel.tsx
│  │  ├─ Dashboard.tsx
│  │  ├─ GamePanel.tsx
│  │  ├─ RoomToolbar.tsx
│  │  └─ ...
│  ├─ lib/
│  │  ├─ badminton.ts
│  │  ├─ realtime.ts
│  │  ├─ score.ts
│  │  └─ storage.ts
│  ├─ App.tsx
│  ├─ styles.css
│  ├─ types.ts
│  └─ worker.ts
├─ package.json
├─ vite.config.ts
└─ wrangler.jsonc
```

## Dokumentasi Detail

- [Arsitektur realtime](docs/architecture.md)
- [Deployment Cloudflare](docs/deployment.md)
- [Super admin](docs/admin.md)

## Quality Policy

Project ini memakai zero warnings policy. Jangan anggap task selesai sebelum perintah berikut lulus:

```bash
bun run check
```

Untuk perubahan yang menyentuh logika skor atau realtime, jalankan juga:

```bash
bun test
```
