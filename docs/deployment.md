# Deployment Cloudflare

Score App production dideploy sebagai Cloudflare Worker full-stack.

## Production URL

```text
https://score.4han.my.id
```

## Resource

- Worker name: `scoreapp-realtime`
- Custom domain: `score.4han.my.id`
- Static assets: `dist/`
- Durable Object classes:
  - `ScoreRoom`
  - `RoomIndex`

Konfigurasi berada di:

```text
wrangler.jsonc
```

## Konfigurasi Worker

Worker memakai:

- `main`: `src/worker.ts`
- `assets.directory`: `./dist`
- `not_found_handling`: `single-page-application`
- `run_worker_first`: `/api/*` dan `/ws/*`
- Durable Object binding:
  - `ROOMS`
  - `INDEX`
- migration:
  - `v1`: `ScoreRoom`
  - `v2`: `RoomIndex`

## Environment dan Secret

Variabel biasa:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`

Secret:

- `ADMIN_SESSION_SECRET`

Set secret dengan:

```bash
bunx wrangler secret put ADMIN_SESSION_SECRET
```

Jangan simpan nilai secret plaintext di repo atau docs.

## Deploy

Pastikan validasi lulus:

```bash
bun run check
bun test
bun run build
```

Dry-run:

```bash
bun run deploy:dry-run
```

Deploy:

```bash
bun run deploy
```

Alternatif langsung:

```bash
bun run build
bunx wrangler deploy
```

## Verifikasi Production

Root app:

```bash
bun -e "console.log(await fetch('https://score.4han.my.id').then(r => r.status))"
```

Buat room:

```bash
bun -e "const game={id:'g1',name:'Tes',players:[{id:'p1',name:'A',color:'#38bdf8'},{id:'p2',name:'B',color:'#fb7185'}],scores:[['','']],zoom:100,isRankingVisible:true,type:'cards'}; console.log(await fetch('https://score.4han.my.id/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({game})}).then(r=>r.json()))"
```

Admin login/session bisa diverifikasi lewat browser di:

```text
https://score.4han.my.id/admin
```

## Local Development

Frontend lokal:

```bash
bun run dev
```

Worker lokal, jika ingin mengetes API dan Durable Object di local Miniflare:

```bash
bunx wrangler dev --port 8787 --ip 127.0.0.1
```

Catatan: frontend `localhost` saat ini diarahkan ke production API untuk fitur realtime, sehingga user bisa membuat room Cloudflare langsung dari Vite dev server.

## Troubleshooting

Jika `bun run check` membaca file `.wrangler/tmp`, pastikan `.wrangler` diabaikan dan dev server Wrangler sudah dimatikan. Folder `.wrangler` adalah output generated lokal dan tidak boleh masuk commit.

Jika deploy gagal karena workers.dev subdomain belum ada, buka Workers & Pages di dashboard Cloudflare atau buat subdomain Workers akun terlebih dahulu.
