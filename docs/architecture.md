# Arsitektur Realtime

Dokumen ini menjelaskan cara Score App menjaga skor tetap sama di beberapa device.

## Gambaran

Ada dua mode penyimpanan:

- Mode lokal: data pemain, game aktif, riwayat, dan tab aktif disimpan di `localStorage`.
- Mode realtime: data utama disimpan di Cloudflare Durable Object per room.

Saat user membuat room realtime, frontend membuat `Game`, mengirimnya ke `POST /api/rooms`, lalu production Worker membuat room ID dan menginisialisasi Durable Object `ScoreRoom`.

## Komponen Utama

Frontend:

- `src/App.tsx`: routing sederhana untuk dashboard, room realtime `/r/:roomId`, dan admin `/admin`.
- `src/components/RoomToolbar.tsx`: status realtime dan tombol salin link.
- `src/components/AdminPanel.tsx`: UI super admin.
- `src/lib/realtime.ts`: kontrak shared untuk state, action, reducer, dan summary room.

Backend:

- `src/worker.ts`: Cloudflare Worker entrypoint, API routes, WebSocket routes, admin routes.
- `ScoreRoom`: Durable Object per room.
- `RoomIndex`: Durable Object global untuk daftar room admin.

## Data Room

`RoomState` adalah sumber kebenaran untuk room realtime:

```ts
type RoomState = {
  roomId: string;
  version: number;
  game: Game;
  history: ArchivedGame[];
  updatedAt: string;
};
```

`version` naik setiap mutation berhasil. Ini membantu client melihat bahwa snapshot berubah.

## Action Realtime

Client tidak mengubah room realtime langsung di localStorage. Client mengirim `RoomAction` ke server:

- `update-card-score`
- `append-card-round`
- `set-card-zoom`
- `toggle-card-ranking`
- `update-badminton-score`
- `append-badminton-set`
- `finish-game`

Server menjalankan reducer `applyRoomAction`, menyimpan state baru ke Durable Object storage, memperbarui `RoomIndex`, lalu broadcast snapshot ke semua WebSocket client.

## WebSocket Flow

1. Client membuka `/r/:roomId`.
2. Client fetch snapshot dari `GET /api/rooms/:roomId`.
3. Client connect ke `GET /ws/rooms/:roomId`.
4. Server menerima WebSocket dan langsung mengirim snapshot terbaru.
5. Saat satu client mengirim action, `ScoreRoom` memproses dan broadcast snapshot ke semua client.
6. Jika WebSocket putus, client mencoba reconnect dan fetch snapshot terbaru.

## HTTP Fallback

Jika WebSocket belum siap, client memakai fallback:

```text
POST /api/rooms/:roomId/actions
```

Fallback ini tetap melewati reducer dan storage yang sama.

## Room Index

Durable Objects tidak menyediakan list semua object secara otomatis. Karena itu Worker memakai `RoomIndex`.

`RoomIndex` menyimpan `RoomSummary`:

```ts
type RoomSummary = {
  createdAt: string;
  isFinished: boolean;
  name: string;
  players: string[];
  roomId: string;
  type: "badminton" | "cards";
  updatedAt: string;
  version: number;
  winner: string | null;
};
```

Setiap kali room dibuat atau berubah, `ScoreRoom` memanggil `RoomIndex` untuk memperbarui summary. Admin memakai index ini untuk melihat dan menghapus room.

## Batasan

- Room lama yang dibuat sebelum `RoomIndex` ada tidak otomatis muncul di admin list sampai room tersebut berubah atau dibuat ulang.
- Clear database admin menghapus room yang tercatat di `RoomIndex`; room yang tidak tercatat tidak ikut diketahui oleh index.
- Semua pemilik link room bisa edit skor. Belum ada role penonton atau token edit terpisah.
