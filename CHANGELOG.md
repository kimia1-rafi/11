# Perubahan build pengembangan KITACOBA

- Menambahkan Cloud Functions untuk menyajikan daftar ujian siswa tanpa membocorkan token, mengambil soal tanpa kunci, menilai jawaban di server, menghitung pelanggaran, dan membuka blokir siswa.
- Menambahkan editor soal manual dengan unggah gambar untuk soal dan opsi jawaban.
- Menambahkan format soal kompleks dan kategori benar/salah.
- Menambahkan jadwal ujian dan ambang pelanggaran pada formulir ujian.
- Menambahkan peringatan pelanggaran 5 detik dengan tombol kembali.
- Menambahkan halaman siswa terkunci dan aksi Admin untuk membuka blokir.
- Menambahkan ekspor XLSX dan memperluas template Excel.
- Memperbarui Firestore/Storage Rules dan panduan deploy.


## UI polish — 30 November 2026
- Tombol Admin dipindahkan ke pojok kanan atas pada halaman login.
- Perbaikan pengalih bahasa dengan penggantian teks yang menjaga elemen HTML di dalam tombol.
- Penambahan transisi hover, micro-interaction, dan partikel latar dashboard yang bergerak sangat halus.
- Menghormati preferensi perangkat untuk mengurangi animasi.
\n## Password Admin\n- Password awal Admin ditetapkan `usahajaya` melalui skrip provisioning Firebase Admin SDK.\n- Menambahkan formulir ganti password di Dashboard Admin → Pengaturan dengan verifikasi password saat ini dan konfirmasi password baru.\n

## 2026-12-01 — Login Admin password-only
- Tombol Admin membuka layar login khusus dengan kolom password saja dan tombol Kembali.
- Password benar langsung membuat sesi Admin dan membuka Dashboard.
- Verifikasi password dilakukan di Cloud Functions; hash + salt disimpan di dokumen server-only.
- Penggantian password Admin dilakukan melalui callable function yang memverifikasi password saat ini.


## 2026-12-01 — Login, startup, dan motion refresh
- Menghapus layar loading penuh yang tertahan saat Firebase lambat.
- Mempercepat tampilan awal dan memuat data dashboard secara bertahap.
- Menetapkan region Cloud Functions `us-central1` untuk login Admin.
- Memperjelas error pembuatan custom token dan kebutuhan izin runtime service account.
- Menambahkan transisi dashboard, hover card, feedback tombol, dan animasi menu yang menghormati reduced-motion.
