# Status KITACOBA — Build Pengembangan

Paket ini memperluas starter sebelumnya dan menambahkan kode Cloud Functions. **Belum boleh dianggap sebagai sistem produksi siap ujian sebelum langkah deploy backend, konfigurasi Firebase, dan pengujian langsung selesai.**

## Sudah ada pada kode paket
- Antarmuka responsif untuk siswa di HP dan Admin di PC; Admin tetap dapat membuka web melalui HP.
- Login dan registrasi siswa berbasis Firebase Authentication; pemeriksaan nama duplikat melalui callable function dan NISN menjadi email login internal.
- Login Admin memakai Firebase Authentication dan custom claim `admin`.
- Pengelolaan kelas (tambah, ubah nama, hapus), mata pelajaran, dan data siswa.
- Pembuatan ujian, token, kelas, mata pelajaran, durasi, jadwal mulai/akhir, dan batas pelanggaran.
- Bank soal melalui Excel/CSV dan editor manual.
- Tiga jenis soal: pilihan ganda sederhana, pilihan ganda kompleks, dan kategori benar/salah.
- Gambar pada soal serta pilihan A–E melalui Firebase Storage; batas unggahan 5 MB per gambar.
- Template Excel ditambah kolom pernyataan kategori dan URL gambar.
- Siswa menerima daftar ujian sesuai kelas dari Cloud Function; token tidak lagi dibaca langsung dari dokumen ujian.
- Cloud Function menyajikan soal tanpa kunci jawaban dan memeriksa nilai di server.
- Autosave draft jawaban dan pemulihan draft saat siswa membuka kembali ujian.
- Peringatan pelanggaran 5 detik dengan tombol “Kembali”; pelanggaran yang melewati hitung mundur dicatat server.
- Pemblokiran berdasarkan ambang pelanggaran dan fitur Admin untuk membuka blokir siswa.
- Hasil hanya dapat dibaca Admin; ekspor rekap nilai ke XLSX.
- Tema, bahasa dasar, halaman Tentang, identitas KITACOBA, dan penanganan timeout loading.

## Belum lengkap / memerlukan pekerjaan lanjutan
- Timer belum sepenuhnya authoritative dari server dan tidak menjamin auto-submit tepat waktu ketika perangkat offline.
- Pemantauan peserta real-time dan dashboard status ujian langsung belum dibuat.
- Editor soal belum memiliki fitur edit/hapus satu per satu; pengelolaan bank soal masih dasar.
- Analitik nilai masih ringkasan dasar, belum grafik dan filter lengkap.
- Pengacakan opsi belum diimplementasikan; urutan soal diacak di browser.
- Proteksi browser hanya pencegahan ringan. Screenshot, split-screen, kamera, perangkat kedua, dan manipulasi browser tidak dapat dicegah secara andal oleh website.
- Pemeriksaan nama duplikat adalah pengecekan awal callable; sekolah perlu kebijakan jika dua siswa memang memiliki nama identik.
- Jadwal dicek saat siswa memulai ujian; belum ada pemaksaan penghentian otomatis tepat pada waktu akhir oleh server.
- Bahasa Inggris belum mencakup seluruh teks dinamis.

## Syarat sebelum bisa digunakan
1. Isi `firebase-config.js` dengan konfigurasi Web App Firebase yang benar.
2. Aktifkan Authentication Email/Password dan buat Firestore Database serta Storage.
3. Pasang custom claim Admin melalui `functions/set-admin-claim.cjs`.
4. Deploy Firestore Rules, Storage Rules, dan Cloud Functions. Deploy Cloud Functions memerlukan project Firebase pada paket Blaze dan penagihan aktif.
5. Uji registrasi, login, impor soal, upload gambar, token, submit, hasil, blokir, dan buka blokir dengan akun percobaan.
6. Jangan gunakan untuk ujian resmi sampai seluruh alur diuji dan kekurangan di atas ditangani.


## Catatan akses Admin
Tombol Admin di pojok kanan atas membuka panel login Admin yang sudah ada. Autentikasi dan hak akses Admin tetap menggunakan Firebase Authentication dan profil/role Admin; tombol UI atau passcode JavaScript saja tidak memberikan hak akses backend. Perubahan ini belum mengubah mekanisme pemberian role Admin atau menyediakan penggantian password bersama.
