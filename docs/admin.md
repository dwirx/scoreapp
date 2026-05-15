# Super Admin

Super admin dipakai untuk mengelola database room realtime.

## URL

```text
https://score.4han.my.id/admin
```

## Fungsi

- Login admin.
- Melihat daftar room realtime yang tercatat.
- Membuka room.
- Menghapus satu room.
- Clear semua room yang tercatat di index admin.

## Keamanan

Frontend tidak menampilkan email default di form login dan tidak menyimpan password.

Backend memakai:

- `ADMIN_EMAIL` untuk email admin yang valid.
- `ADMIN_PASSWORD_HASH` untuk hash password.
- `ADMIN_SESSION_SECRET` untuk tanda tangan cookie session.

Cookie session:

- nama: `score_admin`
- `HttpOnly`
- `SameSite=Lax`
- `Secure` di HTTPS
- masa aktif 8 jam

## Endpoint Admin

Login:

```text
POST /api/admin/login
```

Body:

```json
{
  "email": "admin@example.com",
  "password": "password"
}
```

Session:

```text
GET /api/admin/session
```

Logout:

```text
POST /api/admin/logout
```

List room:

```text
GET /api/admin/rooms
```

Hapus satu room:

```text
DELETE /api/admin/rooms/:roomId
```

Clear semua room tercatat:

```text
DELETE /api/admin/rooms
```

## Cara Kerja Hapus Room

Saat admin menghapus room tertentu:

1. Worker memvalidasi cookie admin.
2. Worker memanggil Durable Object `ScoreRoom` untuk room tersebut.
3. `ScoreRoom` menjalankan `deleteAll()` pada storage room.
4. Semua WebSocket di room ditutup.
5. Worker menghapus summary room dari `RoomIndex`.

Saat admin clear database, Worker membaca daftar room dari `RoomIndex`, menghapus setiap `ScoreRoom` yang tercatat, lalu mengosongkan `RoomIndex`.

## Catatan Operasional

- Daftar admin bergantung pada `RoomIndex`.
- Room realtime yang dibuat sebelum fitur admin index ada mungkin tidak muncul di list sampai room tersebut tersentuh update baru.
- Jika password admin perlu diganti, buat hash SHA-256 baru dan update `ADMIN_PASSWORD_HASH`, lalu deploy ulang.
- Jika ingin memaksa semua session admin lama logout, rotasi `ADMIN_SESSION_SECRET`.
