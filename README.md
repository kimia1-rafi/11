# KITACOBA — Paket Flat (tanpa folder functions)

Paket ini meratakan file backend ke root repository agar seluruh file dapat diunggah langsung melalui GitHub web uploader tanpa membuat folder `functions`.

## Struktur utama
- `index.html`, `style.css`, `app.js` — frontend.
- `firebase-config.js` — konfigurasi Firebase Web.
- `functions.js` — Cloud Functions backend (pengganti `functions/index.js`).
- `package.json` — dependensi Cloud Functions.
- `set-admin-claim.cjs` — utilitas lokal untuk memberi custom claim Admin.
- `firebase.json`, `.firebaseignore`, `firestore.rules`, `storage.rules` — konfigurasi deployment.
- `template-soal.xlsx` — template impor soal.
- `STATUS-FITUR.md` — status fitur dan batasan yang masih ada.

## Konfigurasi Firebase
1. Pilih project Firebase `kitacoba-6758f`.
2. Pastikan `firebase-config.js` berisi konfigurasi Web App project tersebut.
3. Aktifkan Authentication Email/Password, buat Firestore Database, dan aktifkan Storage.
4. Dari folder repository yang berisi `firebase.json`, jalankan:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   ```

   Pilih `kitacoba-6758f`.

5. Install dependensi backend dari root:

   ```bash
   npm install
   ```

6. Deploy rules dan Storage:

   ```bash
   firebase deploy --only firestore:rules,storage
   ```

7. Deploy Cloud Functions:

   ```bash
   firebase deploy --only functions
   ```

   Cloud Functions generasi kedua memerlukan paket Firebase Blaze dengan penagihan aktif. Perhatikan biaya dan kuota.

8. Untuk memberi akses Admin, buat akun melalui Firebase Authentication → Users, salin UID, lalu siapkan service account di luar repository. Atur `GOOGLE_APPLICATION_CREDENTIALS` ke file tersebut, kemudian jalankan:

   ```bash
   node set-admin-claim.cjs UID_ADMIN
   ```

   Jangan pernah mengunggah service-account JSON atau private key ke GitHub.

## GitHub Pages
Upload semua file di ZIP ini ke root repository GitHub Pages. Semua file ada di root; tidak ada folder `functions`. GitHub Pages hanya menyajikan frontend. Backend Cloud Functions tetap harus dideploy ke Firebase secara terpisah.

## Status dan batasan
Paket ini mempertahankan kode aplikasi dari paket pengembangan sebelumnya dan hanya meratakan lokasi file backend beserta konfigurasi deploy. Ini **bukan** pernyataan bahwa semua fitur telah selesai atau lolos pengujian produksi. Baca `STATUS-FITUR.md`; timer server, monitoring real-time, analitik lengkap, pengacakan opsi, serta beberapa alur pengelolaan masih memerlukan pengembangan/pengujian.


## Password awal Admin dan ganti password

Password awal Admin ditetapkan menjadi **`usahajaya`**. Saat tombol Admin ditekan, aplikasi menampilkan layar login khusus yang hanya meminta password. Password diperiksa di Cloud Functions, lalu Admin langsung diarahkan ke Dashboard tanpa memasukkan email.

### Menyiapkan akun Admin pertama kali
1. Di Firebase Console, buka **Authentication → Users** dan buat satu akun Admin untuk mendapatkan UID. Email/password akun Firebase tersebut tidak diminta pada layar login Admin; login Admin menggunakan password khusus yang dikelola Cloud Functions.
2. Siapkan Firebase Admin SDK pada komputer tepercaya dengan kredensial service account melalui `GOOGLE_APPLICATION_CREDENTIALS`. Jangan pernah mengunggah file service-account JSON ke GitHub.
3. Dari folder project, jalankan `npm install` untuk memasang dependency fungsi (jika diperlukan), lalu jalankan:
   `node set-admin-claim.cjs UID_ADMIN`
   Ganti `UID_ADMIN` dengan UID akun Admin yang terlihat di Firebase Authentication.
4. Script akan menetapkan password awal `usahajaya`, custom claim Admin, dan membuat/memperbarui profil `users/{UID}` dengan role `admin`. Logout/login kembali setelah script dijalankan.
5. Deploy ulang Cloud Functions dan Firestore Rules setelah perubahan ini.
6. Buka website, tekan tombol **Admin**, lalu masukkan password awal `usahajaya`. Jika benar, sistem langsung membuka Dashboard Admin tanpa meminta email.
7. Buka **Dashboard Admin → Pengaturan → Keamanan Akun Admin** untuk mengganti password. Masukkan password saat ini, password baru minimal 8 karakter, lalu konfirmasi.

Password Admin disimpan sebagai hash + salt di dokumen `adminConfig/auth` yang ditolak oleh Firestore Rules untuk semua akses client. Pemeriksaan password dan penerbitan Firebase custom token dilakukan di Cloud Functions. Password tidak disimpan di browser atau source code frontend.

**Catatan:** `usahajaya` adalah password sementara/awal sesuai permintaan. Ganti segera setelah login pertama. Jangan menaruh password atau kredensial service account di source code publik.


## Perbaikan login Admin dan animasi antarmuka

- Layar loading penuh dihapus; halaman masuk tampil langsung.
- Dashboard tampil segera setelah profil terverifikasi, data tambahan dimuat sesudahnya.
- Callable login Admin diarahkan ke region `us-central1`.
- Jika login gagal saat pembuatan custom token, pastikan runtime service account Cloud Functions memiliki role **Service Account Token Creator**.

Deploy ulang dari folder project:

```bash
npm install
firebase deploy --only functions,firestore:rules,hosting
```

Untuk mengatur izin, buka Google Cloud Console → IAM, temukan service account runtime function `adminLogin` (lihat di Cloud Functions → `adminLogin` → Runtime service account), lalu berikan role **Service Account Token Creator**. Jangan commit file service-account JSON ke GitHub.
