# Pesona Bumi Lampung

> **"Jelajahi Keindahan Alam, Budaya, dan Pesona Lampung."**

Portal pariwisata resmi dan sistem pemesanan tiket & paket wisata terpadu Provinsi Lampung yang dibangun dengan **HTML5, CSS3, Vanilla JavaScript** di sisi frontend serta **Node.js, Express.js, MySQL, dan Midtrans Snap Payment Gateway** di sisi backend.

---

## 1. Struktur Folder Project

```text
website pesona bumilampung/
├── index.html                  # Halaman Beranda (Hero Carousel, Destinasi Unggulan, Budaya, Kuliner, Galeri, CTA)
├── destinasi.html              # Halaman Daftar Destinasi Wisata + Pencarian & Filter Kategori
├── detail-destinasi.html       # Halaman Detail Destinasi + Galeri, Peta Google Maps, Harga Tiket
├── budaya.html                 # Halaman Budaya & Tradisi Lampung (Siger, Tapis, Nuwo Sesat, Begawi, dll.)
├── kuliner.html                # Halaman Kuliner Khas Lampung (Seruit, Tempoyak, Gulai Taboh, Kopi, dll.)
├── galeri.html                 # Halaman Galeri Foto Modern + Filter Kategori + Lightbox
├── tentang.html                # Halaman Tentang Kami (Sejarah, Visi & Misi, Potensi Wisata)
├── kontak.html                 # Halaman Kontak + Validasi Form JavaScript + Peta Lampung
├── pemesanan.html              # Halaman Pemesanan Tiket/Paket & Keranjang Dinamis
├── checkout.html               # Halaman Checkout & Integrasi Midtrans Snap (QRIS, VA Bank, E-Wallet)
├── tiket.html                  # Halaman Tiket Digital (E-Ticket) + QR Code + Unduh PDF
├── riwayat.html                # Halaman Riwayat Pemesanan & Cek Status Transaksi
├── admin.html                  # Dashboard Admin (Dilindungi JWT Auth)
├── css/
│   └── style.css               # Desain Sistem (Light/Dark Mode, Tapis Motif, Responsif, Print E-Ticket)
├── js/
│   ├── data.js                 # Data Katalog Destinasi, Budaya, Kuliner & Galeri
│   └── script.js               # Logika Interaksi Frontend, Keranjang, Validasi, Checkout & Admin
├── images/
│   ├── logo.png                # Logo Pesona Bumi Lampung (Siger + Alam + Laut)
│   ├── hero.jpg                # Gambar Fallback Hero Panorama
│   ├── destinasi/              # Aset Fallback SVG Destinasi
│   ├── budaya/                 # Aset Fallback SVG Budaya
│   ├── kuliner/                # Aset Fallback SVG Kuliner
│   └── galeri/                 # Aset Fallback SVG Galeri
├── database/
│   └── schema.sql              # Skema Tabel MySQL + Seed Data 8 Destinasi & Paket Wisata
├── server/
│   ├── app.js                  # Entry Point Express.js Server & Static Hosting
│   ├── seed.js                 # Script Seed Akun Admin
│   ├── config/
│   │   ├── db.js               # Koneksi Pool MySQL2
│   │   └── midtrans.js         # Konfigurasi Midtrans Snap & CoreApi + Mapper Status
│   ├── middleware/
│   │   └── auth.js             # Middleware Autentikasi JWT Administrator
│   └── routes/
│       ├── destinations.js     # API Publik Destinasi & Paket Wisata
│       ├── bookings.js         # API Pemesanan, Verifikasi Harga Server, QR E-Ticket & Sync Status
│       ├── webhooks.js         # Webhook Resmi Midtrans dengan Verifikasi Signature SHA-512
│       ├── admin.js            # API Dashboard Admin (KPI, Ubah Status, Harga Tiket, Export CSV)
│       └── contact.js          # API Simpan Pesan Kontak
├── package.json
├── .env.example
└── README.md
```

---

## 2. Penjelasan Fungsi Setiap Halaman

1. **`index.html` (Beranda):** Hero carousel panorama Lampung, pengenalan provinsi, showcase destinasi unggulan, cuplikan budaya & kuliner, galeri foto, ajakan eksplorasi, serta footer informatif.
2. **`destinasi.html` (Destinasi Wisata):** Menampilkan 8+ destinasi wisata Lampung dengan pencarian real-time, filter 6 kategori (*Pantai, Alam, Pegunungan, Air Terjun, Pulau, Sejarah*), tombol *Lihat Detail*, *Pesan Tiket*, dan tautan langsung ke *Google Maps*.
3. **`detail-destinasi.html` (Detail Destinasi):** Breadcrumb navigasi, galeri foto interaktif, deskripsi lengkap, daya tarik utama, aktivitas, fasilitas, tips berkunjung, embed peta Google Maps, harga tiket dewasa/anak, pilihan paket wisata, serta tombol kembali.
4. **`budaya.html` (Budaya & Tradisi):** Mengulas Pakaian Adat Lampung, Siger Lampung, Kain Tapis, Tari Sigeh Pengunten, Tari Melinting, Rumah Adat Nuwo Sesat, Tradisi Begawi, Bahasa & Aksara Had Lampung, serta falsafah *Piil Pesenggiri*.
5. **`kuliner.html` (Kuliner Khas):** Menyajikan Seruit, Tempoyak, Gulai Taboh, Sambal Lampung, Engkak Ketan, Keripik Pisang Lampung, dan Kopi Robusta Lampung lengkap dengan deskripsi dan keunikannya.
6. **`galeri.html` (Galeri Foto):** Grid foto responsif dengan filter kategori (*Wisata, Alam, Budaya, Kuliner*), efek hover elegan, dan modal Lightbox dengan navigasi keyboard/panah.
7. **`tentang.html` (Tentang Kami):** Sejarah, latar belakang, visi & misi, tujuan pengembangan portal, dan 4 pilar potensi pariwisata Lampung.
8. **`kontak.html` (Kontak):** Formulir kontak dengan validasi JavaScript sisi klien dan penyimpanan database, informasi kontak resmi, media sosial, serta peta Provinsi Lampung.
9. **`pemesanan.html` (Pemesanan & Keranjang):** Memilih destinasi, tiket dewasa/anak, paket wisata, tanggal kunjungan, manajemen keranjang (tambah/kurang/hapus item, subtotal, biaya layanan Rp 5.000), dan pengisian data pemesan.
10. **`checkout.html` (Checkout & Pembayaran):** Pilihan metode pembayaran (QRIS, Transfer/VA BCA, BRI, BNI, Mandiri, GoPay, DANA, OVO) yang memicu transaksi resmi Midtrans Snap melalui backend.
11. **`tiket.html` (Tiket Digital / E-Ticket):** Menampilkan kode booking unik, status pembayaran, rincian tiket, QR Code resmi (terbit otomatis ketika status `paid`), dan tombol unduh PDF.
12. **`riwayat.html` (Riwayat Pemesanan):** Pencarian transaksi berdasarkan kode booking atau email pemesan, sinkronisasi status ke payment gateway, dan akses cepat ke E-Ticket.
13. **`admin.html` (Dashboard Admin):** Dilindungi login JWT; menampilkan KPI (total transaksi, pendapatan `paid`, tiket terjual, transaksi `pending`), tabel pemesanan, ubah status, atur harga tiket destinasi, tambah paket wisata, dan ekspor laporan CSV.

---

## 3. Panduan Instalasi & Menjalankan di Visual Studio Code

### Prasyarat
- **Visual Studio Code**
- **Node.js** versi 18+ (`node -v`)
- **MySQL Server** 8.0+ / MariaDB (bisa via XAMPP, Laragon, atau MySQL Installer)
- Akun **Midtrans Sandbox** gratis di [https://dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com)

### Langkah 1 — Buka Project di VS Code
1. Buka **Visual Studio Code**.
2. Pilih **File → Open Folder...** dan arahkan ke folder project ini.
3. Buka terminal terintegrasi di VS Code (`Ctrl + ~`).

### Langkah 2 — Siapkan Database MySQL
1. Pastikan service **MySQL** berjalan.
2. Impor file `database/schema.sql` ke MySQL Anda (via phpMyAdmin, MySQL Workbench, atau terminal):
   ```bash
   mysql -u root -p < database/schema.sql
   ```
   Perintah ini otomatis membuat database `pesona_bumi_lampung`, seluruh tabel, serta mengisi data awal 8 destinasi dan 8 paket wisata.

### Langkah 3 — Instal Dependensi Backend & Konfigurasi `.env`
1. Instal dependensi Node.js:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`:
   ```bash
   copy .env.example .env
   ```
3. Buka file `.env` dan isi kredensial MySQL serta kunci API **Midtrans Sandbox** Anda:
   ```env
   PORT=3000
   BASE_URL=http://localhost:3000

   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=password_mysql_anda
   DB_NAME=pesona_bumi_lampung

   MIDTRANS_IS_PRODUCTION=false
   MIDTRANS_MERCHANT_ID=Gxxxxxxxxx
   MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxxxxxx
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxxxxx

   JWT_SECRET=rahasia_jwt_yang_panjang_dan_acak
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=LampungAdmin#2026
   ```
4. Buat akun admin awal di database:
   ```bash
   npm run seed
   ```

### Langkah 4 — Jalankan Aplikasi
```bash
npm start
```
Buka browser dan kunjungi:
- **Website Utama:** `http://localhost:3000`
- **Dashboard Admin:** `http://localhost:3000/admin.html`

---

## 4. Konfigurasi Webhook & Pengujian Mode Sandbox Midtrans

1. Masuk ke **Midtrans Dashboard (Sandbox)** → menu **Settings → Access Keys** untuk menyalin `Client Key` dan `Server Key` ke `.env`.
2. Untuk menguji **Webhook Notifikasi Otomatis** di komputer lokal (`localhost:3000`), gunakan tunnel seperti **ngrok** atau **Cloudflare Tunnel**:
   ```bash
   ngrok http 3000
   ```
3. Salin URL HTTPS dari ngrok (misal `https://abc123.ngrok-free.app`), lalu pada **Midtrans Dashboard → Settings → Payment → Notification URL**, masukkan:
   ```text
   https://abc123.ngrok-free.app/api/webhooks/midtrans
   ```
4. Lakukan pemesanan di `http://localhost:3000/pemesanan.html` → `checkout.html` → pilih metode pembayaran pada popup Midtrans Snap.
5. Gunakan **Midtrans Payment Simulator** ([https://simulator.sandbox.midtrans.com](https://simulator.sandbox.midtrans.com)) untuk mensimulasikan pembayaran QRIS / Virtual Account BCA / BRI / BNI / Mandiri / GoPay hingga berhasil.
6. Backend akan memverifikasi signature SHA-512 webhook (`SHA512(order_id + status_code + gross_amount + ServerKey)`), mengubah status di MySQL menjadi `paid`, dan menerbitkan **E-Ticket QR Code** di `tiket.html`.

---

## 5. Catatan Keamanan Sistem Pembayaran

- **Validasi Harga di Server:** Nominal tiket/paket dan biaya layanan dihitung ulang dari tabel MySQL pada endpoint `POST /api/bookings` — harga dari sisi browser tidak pernah dipercaya.
- **Tidak Menyimpan Data Kartu:** Seluruh proses input kartu/OTP/pembayaran ditangani langsung oleh Midtrans Snap yang tersertifikasi PCI-DSS.
- **Verifikasi Signature Webhook:** Endpoint `/api/webhooks/midtrans` memvalidasi `signature_key` menggunakan `crypto.timingSafeEqual` sebelum memperbarui status pesanan.
- **Proteksi Admin:** Seluruh endpoint `/api/admin/*` dilindungi token JWT (`Bearer`) dan password di-hash dengan `bcryptjs`.
- **Produksi:** Gunakan HTTPS penuh, ubah `MIDTRANS_IS_PRODUCTION=true`, perbarui `JWT_SECRET` dan `ADMIN_PASSWORD` sebelum deploy ke server produksi.
