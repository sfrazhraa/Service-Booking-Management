# VELTRON MOTORS — Premium Motorcycle Service Booking Website

**PRECISION IN EVERY MOTION**

Proyek UAS Pemrograman Web 1 — Program Studi Sistem Informasi, Universitas Pamulang Kampus Serang.
Tema: *Service Booking Management* (studi kasus bengkel motor premium).

> **Penting:** ini website **simulasi front-end**. Tidak ada server, database, atau sistem bengkel sungguhan.
> Semua data (akun, booking, ulasan) tersimpan di **LocalStorage browser** pada perangkat yang sama.
> Informasi kontak di bagian Kontak adalah **contoh simulasi**, bukan bisnis nyata.

## Cara menjalankan
1. Ekstrak ZIP, buka folder `VELTRON-MOTORS`.
2. Klik dua kali `index.html` (atau buka dengan Live Server di VS Code). Tidak perlu instalasi.
3. Butuh internet untuk memuat jQuery dan Bootstrap dari CDN (lihat bagian Teknologi).

**Akun demo admin:** `admin@veltron.test` / `Admin@123`
Akun pelanggan dibuat sendiri lewat halaman Register (role selalu *customer*).

## Struktur folder
```
VELTRON-MOTORS/
├── index.html      Home: brand, layanan unggulan, Kontak & Lokasi, CTA booking
├── booking.html    Form booking + estimasi biaya + konfirmasi
├── garage.html     Riwayat booking, pencarian, status servis, ulasan, link invoice
├── login.html      Login pelanggan / admin
├── register.html   Registrasi pelanggan
├── admin.html      Dashboard admin: booking, invoice, ulasan, layanan
├── invoice.html    Invoice digital (bisa dicetak) -> invoice.html?id=<ID booking>
├── css/style.css   Seluruh gaya (16 bagian bernomor)
├── js/
│   ├── main.js     Fungsi bersama: data layanan, LocalStorage, sesi, akses, ulasan, notifikasi
│   ├── booking.js  Validasi form, estimasi, simpan booking
│   ├── garage.js   Daftar booking, pencarian, jQuery slideToggle, ulasan
│   ├── auth.js     Login & Register
│   ├── admin.js    Dashboard admin
│   └── invoice.js  Tampilan & cetak invoice
└── assets/
    ├── logo/       <- letakkan logo-primary.png dan logo-emblem.png di sini
    └── images/     <- letakkan hero-motor.jpg dan workshop.jpg di sini
```

## Fitur
- Katalog layanan + estimasi biaya otomatis; booking disimpan di LocalStorage.
- Validasi form (nama, telepon, motor, plat, tahun, tanggal, jam, catatan).
- Garage: riwayat, pencarian (nama motor / nomor polisi), detail (jQuery `slideToggle`), timeline status.
- Alur status: Waiting for Inspection → Under Inspection → In Progress → Quality Control → Completed (+ Cancelled oleh admin).
- Login/Register (hash SHA-256 + salt, simulasi), hak akses admin vs pelanggan.
- Admin: kelola status booking (pencarian + filter status), status pembayaran invoice (filter pembayaran), daftar ulasan, harga layanan.
- Invoice digital per booking, cetak lewat browser (`window.print()`), nomor `INV-<tahun>-<nnnn>`.
- Rating 1–5 + komentar, hanya untuk booking **Completed** milik sendiri, satu ulasan per booking.
- Kontak & Lokasi (data contoh simulasi), tautan Google Maps ke pencarian Kota Serang.

## Teknologi
HTML5 semantik, CSS3 responsif, JavaScript murni (DOM, EventListener, function, kondisi, looping, object),
jQuery 3.7.1 (CDN, halaman Garage), LocalStorage.
Bootstrap 5.3.3 (CDN) **hanya** dipakai di halaman Login, Register, dan Admin.

## Batasan yang perlu diketahui
- Login hanya simulasi di browser; bukan keamanan sungguhan. Siapa pun yang membuka DevTools bisa mengubah data.
- Data tidak berpindah antar browser/perangkat dan hilang jika data situs dihapus.
- Pembayaran tidak ada; status pembayaran diatur manual oleh admin.
- Status servis disimulasikan secara lokal, tidak terhubung dengan bengkel sungguhan.
- File gambar (logo, foto hero, foto bengkel) belum disertakan; halaman menampilkan teks alt sampai file diletakkan di `assets/`.
- Jam, nomor telepon, WhatsApp, dan email di bagian Kontak hanya contoh.
