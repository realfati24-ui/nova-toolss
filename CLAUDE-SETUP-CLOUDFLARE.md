# Prompt untuk Claude: setup Cloudflare NovaTools

Salin semua isi di bawah garis ke Claude (yang punya akses Cloudflare/terminal, mis. Claude Code atau Cowork). Kalau Claude tidak punya akses, minta ia memandu langkah demi langkah.

---

Kamu membantu saya men-deploy proyek NovaTools (repo GitHub: GANTI_DENGAN_URL_REPO_SAYA) ke Cloudflare Pages. Proyek ini Vite + Cloudflare Pages Functions (folder `functions/api`, logika di `server/`). Kerjakan berurutan, jelaskan singkat tiap langkah, dan berhenti bertanya kalau butuh data dari saya.

**Aturan keamanan**: jangan pernah menulis password, AUTH_SECRET, atau token ke file yang di-commit. Pakai Secret di Cloudflare. Buat AUTH_SECRET sendiri dengan `openssl rand -base64 48`.

**Tanya saya dulu**: (1) username dan password Owner, (2) username Admin (opsional) dan passwordnya, (3) nama project yang saya mau (default `nova-tools`).

**Langkah**
1. Cek `wrangler whoami`. Kalau belum login, minta saya jalankan `wrangler login` atau beri API token (izin: Pages Edit, D1 Edit, Workers R2 Storage Edit, Workers KV Storage Edit).
2. Buat D1: `wrangler d1 create nova`. Jalankan schema dari repo: `wrangler d1 execute nova --remote --file=schema.sql`.
3. Buat R2: `wrangler r2 bucket create nova-media`.
4. Buat KV: `wrangler kv namespace create NOVA_KV`.
5. Buat project Pages yang terhubung ke repo GitHub saya (lewat dashboard bila CLI tidak bisa): build command `npm run build`, output directory `dist`, Node 20 (`.node-version` sudah ada).
6. Pasang **Bindings** di Pages > Settings > Bindings, untuk Production dan Preview: D1 `DB` -> database `nova`; R2 `MEDIA` -> bucket `nova-media`; KV `NOVA_KV` -> namespace tadi. Nama variabelnya harus persis begitu.
7. Isi **Variables and Secrets** (sebagai Secret): `AUTH_SECRET` (hasil openssl), `USERS` = `owner:PASS_OWNER,admin:PASS_ADMIN` (format username:password dipisah koma), `OWNER` = username owner, `ADMINS` = username admin (boleh kosong). Opsional: `RAPIDAPI_KEY`; untuk panggilan di jaringan seluler: `TURN_URL`, `TURN_USER`, `TURN_PASS`.
8. Trigger deploy ulang (binding dan variabel baru hanya berlaku setelah deploy).
9. Verifikasi: buka `https://<project>.pages.dev`, cek `POST /api/login` dengan akun owner mengembalikan `role: "owner"`, lalu cek `/api/s/me` dengan token tersebut. Kalau muncul error "D1 (DB) dan R2 (MEDIA) belum dipasang", periksa langkah 6 dan deploy ulang.
10. Beri tahu saya URL final, lalu bantu mengisi repository variable `APP_URL` di GitHub (Settings > Secrets and variables > Actions > Variables) dengan URL itu supaya workflow APK bisa jalan: `gh variable set APP_URL --body "https://<project>.pages.dev"`.

Di akhir, rangkum apa yang sudah dibuat (nama database, bucket, namespace, URL) tanpa menampilkan secret.
