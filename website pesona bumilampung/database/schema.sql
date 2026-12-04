-- ============================================================
-- DATABASE SCHEMA: PESONA BUMI LAMPUNG
-- Mesin: MySQL 8.0+ / MariaDB 10.4+
-- ============================================================

CREATE DATABASE IF NOT EXISTS pesona_bumi_lampung
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pesona_bumi_lampung;

-- 1. Tabel Destinasi Wisata
CREATE TABLE IF NOT EXISTS destinations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  category ENUM('Pantai', 'Alam', 'Pegunungan', 'Air Terjun', 'Pulau', 'Sejarah') NOT NULL,
  location_short VARCHAR(150) NOT NULL,
  location_full VARCHAR(255) NOT NULL,
  short_description TEXT NOT NULL,
  full_description TEXT NOT NULL,
  attractions JSON NOT NULL,
  activities JSON NOT NULL,
  facilities JSON NOT NULL,
  tips JSON NOT NULL,
  image_url VARCHAR(255) NOT NULL,
  gallery_urls JSON NOT NULL,
  maps_url VARCHAR(500) NOT NULL,
  maps_embed_url VARCHAR(500) NOT NULL,
  adult_price INT NOT NULL DEFAULT 25000,
  child_price INT NOT NULL DEFAULT 15000,
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.8,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabel Paket Wisata
CREATE TABLE IF NOT EXISTS tour_packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  destination_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  duration VARCHAR(80) NOT NULL,
  price_per_person INT NOT NULL,
  includes JSON NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_package_destination
    FOREIGN KEY (destination_id) REFERENCES destinations(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Tabel Pemesanan (Bookings)
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL UNIQUE,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(150) NOT NULL,
  customer_whatsapp VARCHAR(30) NOT NULL,
  visit_date DATE NOT NULL,
  subtotal_amount INT NOT NULL,
  service_fee INT NOT NULL DEFAULT 5000,
  total_amount INT NOT NULL,
  total_tickets INT NOT NULL,
  status ENUM('pending', 'paid', 'failed', 'expired', 'cancelled') NOT NULL DEFAULT 'pending',
  payment_method VARCHAR(60) DEFAULT NULL,
  qr_token VARCHAR(120) NOT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_booking_email (customer_email),
  INDEX idx_booking_status (status)
) ENGINE=InnoDB;

-- 4. Tabel Detail Item Pemesanan
CREATE TABLE IF NOT EXISTS booking_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  destination_id INT NOT NULL,
  destination_name VARCHAR(150) NOT NULL,
  package_id INT NULL,
  package_name VARCHAR(150) NULL,
  ticket_type ENUM('dewasa', 'anak', 'paket') NOT NULL,
  ticket_label VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  unit_price INT NOT NULL,
  subtotal INT NOT NULL,
  CONSTRAINT fk_item_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_item_destination
    FOREIGN KEY (destination_id) REFERENCES destinations(id)
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. Tabel Transaksi Pembayaran (Payment Gateway Log)
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  gateway VARCHAR(40) NOT NULL DEFAULT 'midtrans',
  order_id VARCHAR(80) NOT NULL UNIQUE,
  snap_token VARCHAR(255) NULL,
  snap_redirect_url VARCHAR(500) NULL,
  payment_type VARCHAR(60) NULL,
  transaction_id VARCHAR(120) NULL,
  transaction_status VARCHAR(60) NOT NULL DEFAULT 'pending',
  fraud_status VARCHAR(40) NULL,
  gross_amount INT NOT NULL,
  raw_notification JSON NULL,
  paid_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_payment_booking
    FOREIGN KEY (booking_id) REFERENCES bookings(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Tabel Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. Tabel Pesan Kontak
CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- SEED DATA DESTINASI WISATA LAMPUNG
-- ============================================================

INSERT INTO destinations
(slug, name, category, location_short, location_full, short_description, full_description, attractions, activities, facilities, tips, image_url, gallery_urls, maps_url, maps_embed_url, adult_price, child_price, rating, is_featured)
VALUES
(
  'pantai-tanjung-setia',
  'Pantai Tanjung Setia',
  'Pantai',
  'Pesisir Barat, Lampung',
  'Desa Tanjung Setia, Kec. Pesisir Selatan, Kab. Pesisir Barat, Lampung',
  'Surga peselancar kelas dunia dengan ombak Samudra Hindia setinggi 6–7 meter dan garis pantai berpasir keemasan.',
  'Pantai Tanjung Setia di Pesisir Barat merupakan salah satu destinasi selancar terbaik di dunia yang berhadapan langsung dengan Samudra Hindia. Selain ombak Karang Nyimbor yang memicu adrenalin peselancar internasional, pantai ini juga menghadirkan suasana tropis yang tenang dengan deretan pohon kelapa dan panorama matahari terbenam yang memukau.',
  JSON_ARRAY('Ombak Karang Nyimbor bertaraf internasional (WSL Krui Pro)', 'Hamparan pasir keemasan dan barisan nyiur tropis', 'Panorama matahari terbenam Samudra Hindia'),
  JSON_ARRAY('Berselancar (Surfing)', 'Menikmati sunset di tepi pantai', 'Memancing ikan blue marlin', 'Fotografi lanskap pesisir'),
  JSON_ARRAY('Penginapan & Surf Camp', 'Area parkir luas', 'Warung kuliner pesisir', 'Penyewaan papan selancar', 'Toilet & ruang bilas'),
  JSON_ARRAY('Musim ombak terbaik berlangsung pada bulan April hingga Oktober.', 'Gunakan tabir surya dan bawa pelindung kamera dari percikan air laut.', 'Pesan penginapan lebih awal jika berkunjung saat musim kompetisi surfing.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Tanjung_Setia_-_panoramio.jpg?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Tanjung_Setia_-_panoramio.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/14._Pantai_pesisir_barat_Liwa,_Lampung_2016_(2).jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Batu_layar.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Pantai+Tanjung+Setia+Lampung',
  'https://maps.google.com/maps?q=Pantai%20Tanjung%20Setia%20Lampung&t=&z=13&ie=UTF8&iwloc=&output=embed',
  25000, 15000, 4.9, 1
),
(
  'pulau-pahawang',
  'Pulau Pahawang',
  'Pulau',
  'Pesawaran, Lampung',
  'Kec. Marga Punduh, Kab. Pesawaran, Provinsi Lampung',
  'Permata bahari Teluk Lampung dengan pasir timbul putih bersih, air sebening kristal, dan taman terumbu karang yang mempesona.',
  'Pulau Pahawang terkenal sebagai destinasi bahari paling populer di Lampung. Terdiri dari Pahawang Besar dan Pahawang Kecil, pulau ini menawarkan keindahan terumbu karang yang terjaga, ikan badut (nemo) di Taman Nemo, serta jembatan pasir timbul yang muncul saat air surut.',
  JSON_ARRAY('Taman Laut & spot snorkeling Taman Nemo', 'Jembatan pasir timbul Pahawang Kecil', 'Air laut biru toska sebening kristal'),
  JSON_ARRAY('Snorkeling & Freediving', 'Island Hopping (Kelagian & Cukuh Bedil)', 'Banana Boat & Kano', 'Menginap di vila terapung'),
  JSON_ARRAY('Dermaga perahu wisata', 'Penyewaan alat snorkeling & pelampung', 'Vila & homestay pinggir pantai', 'Mushola & kamar bilas air tawar'),
  JSON_ARRAY('Berangkat dari Dermaga Ketapang pagi hari pukul 07.30 WIB agar kondisi air masih jernih.', 'Gunakan sunblock ramah terumbu karang (reef-safe) dan jangan menginjak karang.', 'Siapkan uang tunai secukupnya untuk jajan kuliner pulau.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Pahawang_Island,_Indonesia_(Unsplash).jpg?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Pahawang_Island,_Indonesia_(Unsplash).jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Landscape_of_coconut_island_in_Kiluan_Bay.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Menara_Siger.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Pulau+Pahawang+Pesawaran+Lampung',
  'https://maps.google.com/maps?q=Pulau%20Pahawang%20Lampung&t=&z=13&ie=UTF8&iwloc=&output=embed',
  35000, 20000, 4.9, 1
),
(
  'teluk-kiluan',
  'Teluk Kiluan',
  'Alam',
  'Tanggamus, Lampung',
  'Pekon Kiluan Negeri, Kec. Kelumbayan, Kab. Tanggamus, Lampung',
  'Teluk eksotis tempat lumba-lumba liar menari di perairan biru serta laguna alami tersembunyi di balik tebing karang.',
  'Teluk Kiluan merupakan keajaiban alam pesisir selatan Lampung yang menjadi jalur migrasi ratusan lumba-lumba hidung botol dan lumba-lumba paruh panjang. Selain tur perahu jukung menyaksikan lumba-lumba di pagi hari, wisatawan dapat menjelajahi Laguna Gayau dan Pulau Kelapa.',
  JSON_ARRAY('Atraksi ratusan lumba-lumba liar di alam bebas', 'Laguna Gayau dengan air biru jernih di balik tebing', 'Pasir putih Pulau Kelapa'),
  JSON_ARRAY('Dolphin watching dengan perahu jukung', 'Berenang di Laguna Gayau', 'Trekking ringan pesisir tebing', 'Camping & fotografi alam'),
  JSON_ARRAY('Perahu jukung tradisional berkapasitas 3–4 orang', 'Homestay warga lokal', 'Pemandu wisata bahari', 'Warung makan seafood segar'),
  JSON_ARRAY('Tur lumba-lumba dimulai pukul 06.00 WIB, sehingga disarankan menginap semalam sebelumnya.', 'Gunakan kendaraan dengan ground clearance memadai karena rute melewati perbukitan.', 'Bawa obat anti mabuk laut jika sensitif terhadap ombak.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Landscape_of_coconut_island_in_Kiluan_Bay.jpg?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Landscape_of_coconut_island_in_Kiluan_Bay.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Pahawang_Island,_Indonesia_(Unsplash).jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Batu_layar.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Teluk+Kiluan+Tanggamus+Lampung',
  'https://maps.google.com/maps?q=Teluk%20Kiluan%20Lampung&t=&z=13&ie=UTF8&iwloc=&output=embed',
  40000, 25000, 4.8, 1
),
(
  'taman-nasional-way-kambas',
  'Taman Nasional Way Kambas',
  'Alam',
  'Lampung Timur, Lampung',
  'Kec. Labuhan Ratu, Kab. Lampung Timur, Provinsi Lampung',
  'Kawasan konservasi bersejarah seluas 125.000 hektar yang menjadi rumah bagi Gajah Sumatera dan Badak Sumatera yang langka.',
  'Taman Nasional Way Kambas (TNWK) adalah salah satu taman nasional tertua di Indonesia yang berperan penting dalam pelestarian satwa endemik Sumatera. Pengunjung dapat mengenal program konservasi Gajah Sumatera, menikmati padang savana alami, serta merasakan ekowisata hutan hujan dataran rendah.',
  JSON_ARRAY('Pusat Konservasi Gajah Sumatera', 'Suaka Rhino Sumatera (konservasi badak)', 'Ekosistem hutan rawa dan padang savana'),
  JSON_ARRAY('Edukasi konservasi & interaksi terpandu dengan gajah', 'Pengamatan burung liar (birdwatching)', 'Tur edukasi lingkungan untuk keluarga & pelajar', 'Fotografi satwa dan savana'),
  JSON_ARRAY('Pusat informasi konservasi', 'Area parkir & shelter pengunjung', 'Pemandu wisata resmi TNWK', 'Kantin & toko suvenir khas Lampung'),
  JSON_ARRAY('Kunjungi pada pagi hari (08.00–11.00 WIB) saat satwa lebih aktif.', 'Patuhi seluruh arahan pawang dan jaga jarak aman sesuai aturan konservasi.', 'Jangan membuang sampah atau memberi makan satwa sembarangan.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Way_Kambas.JPG?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Way_Kambas.JPG?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Taman_Nasional_Way_Kambas.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Senjakala_Way_Kambas.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Taman+Nasional+Way+Kambas+Lampung',
  'https://maps.google.com/maps?q=Taman%20Nasional%20Way%20Kambas%20Lampung&t=&z=12&ie=UTF8&iwloc=&output=embed',
  30000, 15000, 4.8, 1
),
(
  'gunung-anak-krakatau',
  'Gunung Anak Krakatau',
  'Pegunungan',
  'Selat Sunda, Lampung Selatan',
  'Kawasan Cagar Alam Laut Kepulauan Krakatau, Kab. Lampung Selatan, Lampung',
  'Gunung api legendaris di tengah Selat Sunda dengan lanskap vulkanik dramatis dan sejarah geologi yang mendunia.',
  'Terbentuk pasca letusan dahsyat Gunung Krakatau tahun 1883, Kepulauan Krakatau menawarkan pengalaman wisata geologi dan bahari yang tiada duanya. Pengunjung dapat berlayar dari Dermaga Canti Kalianda menuju Pulau Sebesi dan memandangi siluet megah Gunung Anak Krakatau dari zona aman yang ditetapkan.',
  JSON_ARRAY('Panorama kerucut vulkanik Gunung Anak Krakatau', 'Pantai pasir hitam vulkanik & Pulau Sebesi', 'Terumbu karang eksotis di sekitar Lagoon Cabe'),
  JSON_ARRAY('Pelayaran wisata Kepulauan Krakatau', 'Snorkeling di sekitar Pulau Sebesi & Umang-Umang', 'Wisata sejarah geologi & fotografi sunrise', 'Island hopping dari Kalianda'),
  JSON_ARRAY('Kapal wisata charter dari Dermaga Canti', 'Homestay di Pulau Sebesi', 'Pemandu ekspedisi lokal bersertifikat', 'Pelampung & perlengkapan keselamatan laut'),
  JSON_ARRAY('Wajib memeriksa status aktivitas vulkanik PVMBG dan mematuhi radius aman.', 'Berangkatlah bersama operator wisata resmi dari Dermaga Canti Kalianda.', 'Bawa jaket anti angin, air minum cukup, dan dry bag untuk perangkat elektronik.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Gunung_Anak_Krakatau.jpg?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Gunung_Anak_Krakatau.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Anak_Krakatau.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Menara_Siger.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Gunung+Anak+Krakatau+Lampung',
  'https://maps.google.com/maps?q=Gunung%20Anak%20Krakatau&t=&z=11&ie=UTF8&iwloc=&output=embed',
  75000, 45000, 4.9, 1
),
(
  'air-terjun-putri-malu',
  'Air Terjun Putri Malu',
  'Air Terjun',
  'Way Kanan, Lampung',
  'Kampung Juku Batu, Kec. Banjit, Kab. Way Kanan, Lampung',
  'Air terjun ikonik setinggi 80 meter di tengah hutan hijau Way Kanan dengan aliran melengkung anggun seperti punggung wanita.',
  'Air Terjun Putri Malu adalah permata tersembunyi di dataran tinggi Kabupaten Way Kanan. Dikelilingi hutan lindung Register 24 Bukit Punggur yang sejuk, aliran airnya jatuh dari tebing setinggi sekitar 80 meter membentuk lengkungan unik di antara bebatuan alami dan pepohonan rindang.',
  JSON_ARRAY('Air terjun setinggi ±80 meter dengan aliran melengkung khas', 'Hutan hujan tropis yang asri dan udara pegunungan sejuk', 'Kolam alami jernih di dasar air terjun'),
  JSON_ARRAY('Trekking hutan & jalur ojek wisata', 'Bermain air & relaksasi alam', 'Fotografi alam & piknik', 'Camping di area yang diizinkan'),
  JSON_ARRAY('Pos retribusi & area parkir desa wisata', 'Jasa ojek trail lokal dari pos utama', 'Gazebo istirahat & warung sederhana', 'Pemandu lokal Kampung Juku Batu'),
  JSON_ARRAY('Gunakan sepatu trekking anti-selip karena jalur tanah bisa licin setelah hujan.', 'Disarankan menyewa ojek lokal untuk menempuh jalur berbukit menuju bibir tebing.', 'Datang saat pagi hingga siang hari dan hindari musim hujan lebat.'),
  'images/destinasi/putri-malu.jpg',
  JSON_ARRAY('images/destinasi/putri-malu.jpg', 'https://commons.wikimedia.org/wiki/Special:FilePath/Senjakala_Way_Kambas.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Air+Terjun+Putri+Malu+Way+Kanan+Lampung',
  'https://maps.google.com/maps?q=Air%20Terjun%20Putri%20Malu%20Way%20Kanan%20Lampung&t=&z=13&ie=UTF8&iwloc=&output=embed',
  20000, 10000, 4.7, 0
),
(
  'pantai-gigi-hiu',
  'Pantai Gigi Hiu',
  'Pantai',
  'Tanggamus, Lampung',
  'Pekon Pegadungan, Kec. Kelumbayan, Kab. Tanggamus, Lampung',
  'Gugusan karang tajam menjulang tinggi menyerupai deretan gigi hiu yang berhadapan dengan ombak dramatis Samudra Hindia.',
  'Pantai Gigi Hiu atau Batu Layar merupakan destinasi fotografi alam paling dramatis di Lampung. Formasi batuan karang runcing setinggi 1 hingga 10 meter berdiri gagah dihantam deburan ombak laut selatan, menciptakan pemandangan luar biasa indah saat matahari terbit maupun senja.',
  JSON_ARRAY('Formasi karang runcing alami setinggi hingga 10 meter', 'Deburan ombak kuat berlatar langit keemasan', 'Spot fotografi lanskap kelas dunia'),
  JSON_ARRAY('Fotografi sunrise & long exposure', 'Eksplorasi bentang alam pesisir', 'Menikmati panorama laut dari tepi karang aman'),
  JSON_ARRAY('Area parkir warga lokal', 'Pemandu jalan setapak dari desa', 'Penginapan sederhana di sekitar Pegadungan'),
  JSON_ARRAY('Pantai ini tidak disarankan untuk berenang karena ombak besar dan karang tajam.', 'Gunakan alas kaki kokoh dan tetap berhati-hati saat melangkah di atas batu karang.', 'Waktu terbaik berkunjung adalah subuh untuk mengejar matahari terbit.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Batu_layar.jpg?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Batu_layar.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Tanjung_Setia_-_panoramio.jpg?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Landscape_of_coconut_island_in_Kiluan_Bay.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Pantai+Gigi+Hiu+Tanggamus+Lampung',
  'https://maps.google.com/maps?q=Pantai%20Gigi%20Hiu%20Lampung&t=&z=13&ie=UTF8&iwloc=&output=embed',
  25000, 15000, 4.9, 1
),
(
  'lembah-hijau',
  'Taman Wisata Lembah Hijau',
  'Sejarah',
  'Bandar Lampung',
  'Jl. Raden Imba Kesuma Ratu No. 21, Sukadana Ham, Kec. Tanjung Karang Barat, Kota Bandar Lampung',
  'Destinasi rekreasi keluarga, taman satwa edukatif, dan wahana alam terpadu di perbukitan hijau Kota Bandar Lampung.',
  'Lembah Hijau merupakan taman wisata terpadu seluas sekitar 30 hektar di Bandar Lampung yang memadukan taman rekreasi air, taman satwa edukatif, wahana outbound, serta pengenalan budaya lokal. Lokasinya yang berada di lembah perbukitan memberikan udara sejuk dan nyaman bagi wisatawan keluarga.',
  JSON_ARRAY('Taman satwa edukatif & taman burung', 'Waterboom dengan perosotan keluarga', 'Nuansa perbukitan hijau di tengah kota'),
  JSON_ARRAY('Wisata edukasi satwa bersama keluarga', 'Bermain air di wahana waterboom', 'Outbound, flying fox & berkuda', 'Kuliner & bersantai di gazebo'),
  JSON_ARRAY('Area parkir luas untuk bus & mobil', 'Restoran & food court', 'Mushola & toilet bersih', 'Cottage penginapan & ruang pertemuan'),
  JSON_ARRAY('Cocok dikunjungi bersama anak-anak pada akhir pekan atau libur sekolah.', 'Bawa pakaian ganti jika berencana masuk ke area waterboom.', 'Datang lebih pagi agar dapat menjelajahi taman satwa sebelum cuaca terik.'),
  'https://commons.wikimedia.org/wiki/Special:FilePath/Bundaran_Tugu_Adipura_Bandar_Lampung.JPG?width=1200',
  JSON_ARRAY('https://commons.wikimedia.org/wiki/Special:FilePath/Bundaran_Tugu_Adipura_Bandar_Lampung.JPG?width=1200', 'https://commons.wikimedia.org/wiki/Special:FilePath/Taman_Nasional_Way_Kambas.jpg?width=1200'),
  'https://www.google.com/maps/search/?api=1&query=Lembah+Hijau+Bandar+Lampung',
  'https://maps.google.com/maps?q=Lembah%20Hijau%20Bandar%20Lampung&t=&z=14&ie=UTF8&iwloc=&output=embed',
  50000, 35000, 4.6, 0
)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ============================================================
-- SEED DATA PAKET WISATA
-- ============================================================

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Surfer Paradise (Full Day)', 'Akses pantai, penyewaan papan selancar pemula, sesi foto, dan makan siang kuliner pesisir Krui.', '1 Hari (08.00 - 17.00)', 275000, JSON_ARRAY('Tiket masuk', 'Sewa papan selancar 4 jam', 'Pemandu lokal', 'Makan siang seafood', 'Dokumentasi')
FROM destinations WHERE slug = 'pantai-tanjung-setia'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Surfer Paradise (Full Day)');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Snorkeling & Hopping Island Pahawang', 'Wisata bahari lengkap mengelilingi Pulau Pahawang Besar, Pahawang Kecil, Kelagian, dan Taman Nemo.', '1 Hari (08.00 - 16.30)', 225000, JSON_ARRAY('Tiket masuk pulau', 'Kapal wisata PP dari Ketapang', 'Alat snorkeling & pelampung', 'Makan siang box', 'Foto underwater')
FROM destinations WHERE slug = 'pulau-pahawang'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Snorkeling & Hopping Island Pahawang');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Dolphin Watching & Laguna Gayau', 'Tur perahu jukung pagi hari berburu momen lumba-lumba liar dilanjutkan eksplorasi Laguna Gayau.', '2 Hari 1 Malam', 450000, JSON_ARRAY('Tiket wisata & retribusi', 'Perahu jukung dolphin tour', 'Homestay 1 malam', 'Makan 3x khas pesisir', 'Pemandu lokal')
FROM destinations WHERE slug = 'teluk-kiluan'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Dolphin Watching & Laguna Gayau');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Edukasi Konservasi Way Kambas', 'Kunjungan terpandu ke Pusat Konservasi Gajah Sumatera dan tur pengetahuan ekosistem Taman Nasional.', '1 Hari (08.00 - 15.00)', 185000, JSON_ARRAY('Tiket masuk TNWK', 'Pemandu konservasi resmi', 'Sesi edukasi & makan siang', 'Air mineral & suvenir')
FROM destinations WHERE slug = 'taman-nasional-way-kambas'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Edukasi Konservasi Way Kambas');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Ekspedisi Krakatau & Pulau Sebesi', 'Pelayaran wisata menuju Pulau Sebesi dan panorama Gunung Anak Krakatau serta snorkeling terumbu karang.', '2 Hari 1 Malam', 650000, JSON_ARRAY('Tiket cagar alam laut', 'Kapal ekspedisi PP Dermaga Canti', 'Homestay Pulau Sebesi', 'Alat snorkeling', 'Makan 4x & dokumentasi')
FROM destinations WHERE slug = 'gunung-anak-krakatau'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Ekspedisi Krakatau & Pulau Sebesi');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Trekking Air Terjun Putri Malu', 'Perjalanan ojek wisata dan trekking aman menuju Air Terjun Putri Malu bersama pemandu desa.', '1 Hari (07.30 - 15.00)', 160000, JSON_ARRAY('Tiket masuk kawasan', 'Ojek trail PP', 'Pemandu desa wisata', 'Kopi Lampung & makan siang')
FROM destinations WHERE slug = 'air-terjun-putri-malu'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Trekking Air Terjun Putri Malu');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Sunrise Photo Trip Gigi Hiu', 'Tur khusus fotografi matahari terbit di gugusan karang Gigi Hiu dengan pemandu lokal berpengalaman.', '1 Hari (04.30 - 11.00)', 195000, JSON_ARRAY('Tiket masuk & parkir', 'Pemandu jalur karang', 'Sarapan & kopi hangat', 'Bantuan spot foto terbaik')
FROM destinations WHERE slug = 'pantai-gigi-hiu'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Sunrise Photo Trip Gigi Hiu');

INSERT INTO tour_packages (destination_id, name, description, duration, price_per_person, includes)
SELECT id, 'Paket Keluarga Lembah Hijau All-In', 'Akses penuh Taman Satwa, Waterboom, dan voucher kuliner keluarga di Lembah Hijau.', '1 Hari (09.00 - 17.00)', 125000, JSON_ARRAY('Tiket terusan Taman Satwa & Waterboom', 'Gazebo istirahat', 'Voucher minuman segar')
FROM destinations WHERE slug = 'lembah-hijau'
AND NOT EXISTS (SELECT 1 FROM tour_packages WHERE name = 'Paket Keluarga Lembah Hijau All-In');
