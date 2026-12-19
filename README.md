# NovaTools (versi Netlify)

## Deploy
1. Upload isi folder ini ke repo GitHub.
2. app.netlify.com > Add new site > Import an existing project > pilih repo > Deploy.
3. Site configuration > Environment variables: isi USERS, AUTH_SECRET, (opsional) INVITE_CODE dan RAPIDAPI_KEY.
4. Deploys > Trigger deploy > Deploy site.

## Jalankan di komputer
    npm install
    npx netlify dev

## Preset sendiri
Edit public/presets.json, bagian "koleksi": { "fmt": "5MB", "url": "https://..." }

## Nova AI (chat)
Mesin buatan sendiri, tanpa API key dan tanpa model luar (`src/nova-brain.js`, `src/nova-school.js`).
- Matematika: hitungan, persen, persamaan linear dan kuadrat, luas/keliling bangun datar.
- Pengetahuan sekolah: hanya yang ada di `FACTS`. Tambah baris untuk menambah materi.
- Bahasa: Indonesia; Inggris dasar; Arab, Rusia, Thai (sapaan, hitungan, sebagian fakta); Mandarin, Jepang, Korea (sapaan, hitungan).
- Belajar: `ajari: pertanyaan = jawaban` (tersimpan di browser masing-masing).

## Fitur sosial (v2)
Status foto/video/teks, follow, cari teman, chat orang asli (teks, foto, video, voice note), telepon dan video call, login Owner/Admin.

### Pasang di Cloudflare Pages
1. **D1**: Storage & Databases > D1 > buat database `nova`, buka Console, tempel isi `schema.sql`, jalankan.
2. **R2**: R2 > buat bucket `nova-media`.
3. Pages > project > Settings > **Bindings**: D1 -> variabel `DB`; R2 -> variabel `MEDIA`; KV -> `NOVA_KV` (sudah ada dari versi sebelumnya).
4. Pages > Settings > **Variables and Secrets**:
   - `USERS` = `owner:passwordKuat,admin1:passwordLain` (akun Owner/Admin harus ada di sini)
   - `OWNER` = `owner` (satu atau lebih username, dipisah koma)
   - `ADMINS` = `admin1` (opsional, dipisah koma)
   - `AUTH_SECRET` = teks acak panjang
   - Opsional untuk panggilan di jaringan seluler/ketat: `TURN_URL`, `TURN_USER`, `TURN_PASS` (server TURN, mis. dari Cloudflare Calls atau metered.ca)
5. Deploy ulang.

### Peran
- **Owner**: blokir/buka blokir siapa saja (kecuali owner lain), hapus status apa pun.
- **Admin**: blokir user biasa, hapus status apa pun.
- Username Owner/Admin tidak bisa didaftarkan orang lain.

### Batasan versi ini
- Chat dan sinyal telepon memakai polling (chat 2,5 dtk saat dibuka; telepon masuk cek tiap 5 dtk). Cukup untuk ratusan user; untuk skala besar, ganti ke Durable Objects/WebSocket.
- Panggilan hanya 1-lawan-1 dan tanpa TURN bisa gagal di sebagian jaringan seluler.
- Media maks 50 MB per file, disimpan di R2.

### Centang biru
- Owner dan Admin: otomatis.
- User biasa: otomatis saat punya 1.000 pengikut (dihitung dari data follow, tanpa pengajuan).
- Tampil di feed, pencarian, daftar chat, dan profil. Ubah ambang batas di `vf` pada `server/social.js`.

### Stiker
Chat punya tombol stiker: emoji besar bawaan dan stiker sendiri (buat dari gambar, maks 60). Jalankan ulang `schema.sql` di D1 Console untuk membuat tabel `stickers` (aman, tidak menghapus data).

## APK Android
APK adalah pembungkus (Capacitor) yang membuka situs Cloudflare Pages-mu, jadi semua fitur dan data sama dengan versi web. Perlu internet.

1. Deploy dulu ke Cloudflare Pages (lihat `CLAUDE-SETUP-CLOUDFLARE.md`).
2. GitHub repo > Settings > Secrets and variables > Actions > **Variables** > tambah `APP_URL` = `https://nama-project.pages.dev`.
3. Tab **Actions** > "Build APK" > Run workflow. Hasilnya ada di Artifacts (`NovaTools-apk`).
4. Untuk rilis publik: `git tag v1.0.0 && git push --tags`. APK otomatis muncul di halaman **Releases**.

APK yang dihasilkan adalah debug-signed: bisa langsung dipasang di HP, tapi belum untuk Google Play (perlu keystore rilis). Download file (tombol simpan) di dalam APK bisa terbatas karena batasan WebView.
