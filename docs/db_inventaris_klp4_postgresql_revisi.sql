-- =====================================================
-- Database Sistem Penerimaan Barang Masuk HOMEY (Kelompok 4)
-- Diselaraskan dengan Use Case Specification, Skenario,
-- Sequence Diagram, dan Class Diagram (entity: Akun, BarangMasuk)
-- DBMS: PostgreSQL (dijalankan lewat pgAdmin Query Tool)
--
-- Langkah:
-- 1. Di pgAdmin: klik kanan Databases > Create > Database...
--    beri nama: db_barang_masuk
-- 2. Buka Query Tool pada database tersebut
-- 3. Jalankan seluruh script ini (F5)
-- =====================================================

-- Ekstensi untuk hash kata sandi (bcrypt)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Hapus objek lama jika script dijalankan ulang
DROP VIEW  IF EXISTS v_riwayat_barang;
DROP TABLE IF EXISTS barang_masuk;
DROP TABLE IF EXISTS akun;

-- -----------------------------------------------------
-- Tabel: akun  (<<entity>> Akun)
-- Catatan:
--   - Peran sesuai spesifikasi: 'administrator' dan 'karyawan' (default 'karyawan')
--   - Kolom email hanya wajib untuk administrator (hardcode); karyawan boleh NULL
--   - Kolom is_active mendukung soft delete (UC-02) agar akun nonaktif tidak bisa
--     login lagi sementara data barang & nama penambahnya tetap utuh
-- -----------------------------------------------------
CREATE TABLE akun (
  id_akun         VARCHAR(20)  PRIMARY KEY,
  nama_lengkap    VARCHAR(100) NOT NULL,
  nama_pengguna   VARCHAR(50)  NOT NULL UNIQUE,   -- cekNamaPengguna() (case-sensitive di PostgreSQL)
  kata_sandi      VARCHAR(255) NOT NULL,          -- hash bcrypt (validasi minimal 8 karakter di aplikasi)
  email           VARCHAR(100) UNIQUE,            -- cekEmail() (khusus administrator untuk UC-04)
  peran           VARCHAR(20)  NOT NULL DEFAULT 'karyawan'
                  CHECK (peran IN ('administrator', 'karyawan')),
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  tanggal_dibuat  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------
-- Tabel: barang_masuk  (<<entity>> BarangMasuk)
-- Relasi:
--   Akun 1 --- 0..* BarangMasuk  (menambah / penambah)
--   Akun 1 --- 0..* BarangMasuk  (mengubah / pengubah)
-- Catatan:
--   - Kolom foto bersifat NOT NULL (wajib dilampirkan, maksimal 1 foto <= 2 MB di aplikasi)
--   - Kolom catatan bersifat opsional (boleh NULL)
--   - ON DELETE SET NULL pada penambah & pengubah menjamin data barang tetap
--     tersimpan (UC-02) meskipun dilakukan hard delete pada tabel akun
-- -----------------------------------------------------
CREATE TABLE barang_masuk (
  id_barang          VARCHAR(20)  PRIMARY KEY,
  tanggal_diterima   DATE         NOT NULL,
  nama_barang        VARCHAR(100) NOT NULL,
  kategori           VARCHAR(50)  NOT NULL,
  jumlah             INTEGER      NOT NULL CHECK (jumlah > 0),
  satuan             VARCHAR(20)  NOT NULL,
  pemasok            VARCHAR(100) NOT NULL,
  catatan            TEXT,
  foto               VARCHAR(255) NOT NULL,        -- path / nama file foto (wajib, UC-03)
  penambah           VARCHAR(20),
  waktu_ditambahkan  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pengubah           VARCHAR(20),
  waktu_diubah       TIMESTAMP,
  CONSTRAINT fk_barang_penambah FOREIGN KEY (penambah)
    REFERENCES akun (id_akun) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_barang_pengubah FOREIGN KEY (pengubah)
    REFERENCES akun (id_akun) ON UPDATE CASCADE ON DELETE SET NULL
);

-- Indeks untuk cariBarang() (nama barang / pemasok / kategori / tanggal) & cariRiwayat()
CREATE INDEX idx_barang_tanggal  ON barang_masuk (tanggal_diterima);
CREATE INDEX idx_barang_kategori ON barang_masuk (kategori);
CREATE INDEX idx_barang_nama     ON barang_masuk (nama_barang);
CREATE INDEX idx_barang_pemasok  ON barang_masuk (pemasok);

-- -----------------------------------------------------
-- View riwayat (untuk HalamanRiwayat & eksporLaporan)
-- Menggunakan LEFT JOIN agar data barang tetap muncul meski akun penambah dihapus
-- -----------------------------------------------------
CREATE VIEW v_riwayat_barang AS
SELECT
  b.id_barang,
  b.tanggal_diterima,
  b.nama_barang,
  b.kategori,
  b.jumlah,
  b.satuan,
  b.pemasok,
  b.catatan,
  b.foto,
  COALESCE(a1.nama_lengkap, 'Akun Terhapus') AS nama_penambah,
  b.waktu_ditambahkan,
  a2.nama_lengkap AS nama_pengubah,
  b.waktu_diubah
FROM barang_masuk b
LEFT JOIN akun a1 ON a1.id_akun = b.penambah
LEFT JOIN akun a2 ON a2.id_akun = b.pengubah
ORDER BY b.tanggal_diterima DESC, b.waktu_ditambahkan DESC;

-- -----------------------------------------------------
-- Data contoh (diselaraskan dengan tabel simulasi Skenario Use Case HOMEY)
-- Kata sandi di-hash dengan bcrypt (minimal 8 karakter)
-- -----------------------------------------------------
INSERT INTO akun (id_akun, nama_lengkap, nama_pengguna, kata_sandi, email, peran, tanggal_dibuat) VALUES
('AKN001', 'Andi Pratama', 'admin', crypt('Admin#2026', gen_salt('bf')), 'homeyadminbangau@gmail.com', 'administrator', '2026-01-05 08:00:00'),
('AKN002', 'Rina',         'rina',  crypt('Rina#2026',  gen_salt('bf')), NULL,                    'karyawan',      '2026-02-10 08:00:00'),
('AKN003', 'Budi',         'budi',  crypt('Budi#2026',  gen_salt('bf')), NULL,                    'karyawan',      '2026-02-10 08:00:00'),
('AKN004', 'Sari',         'sari',  crypt('Sari#2026',  gen_salt('bf')), NULL,                    'karyawan',      '2026-03-01 08:00:00');

INSERT INTO barang_masuk
(id_barang, tanggal_diterima, nama_barang, kategori, jumlah, satuan, pemasok, catatan, foto, penambah) VALUES
('BRG001', '2026-10-24', 'Susu UHT Full Cream', 'Belanjaan', 12, 'liter', 'Toko Segar Jaya', NULL, 'uploads/susu-uht-full-cream.jpg', 'AKN002'),
('BRG002', '2026-10-24', 'Biji Kopi Arabika',   'Belanjaan',  2, 'unit',  'Kopi Nusantara',  NULL, 'uploads/biji-kopi-arabika.jpg',   'AKN003'),
('BRG003', '2026-10-24', 'Gelas Cup 12 oz',     'Paket',      3, 'unit',  'Grosir Makmur',   NULL, 'uploads/gelas-cup-12oz.jpg',      'AKN002'),
('BRG004', '2026-10-24', 'Gula Pasir',          'Belanjaan',  7, 'unit',  'Toko Segar Jaya', NULL, 'uploads/gula-pasir.jpg',          'AKN003');

-- -----------------------------------------------------
-- Contoh query sesuai method pada Class Diagram:
-- -----------------------------------------------------
-- 1. validasi(namaPengguna, kataSandi) - UC-01 (case-sensitive & hanya akun aktif):
-- SELECT id_akun, nama_lengkap, nama_pengguna, peran
-- FROM akun
-- WHERE nama_pengguna = 'rina'
--   AND kata_sandi = crypt('Rina#2026', kata_sandi)
--   AND is_active = TRUE;
--
-- 2. hapusAkun(idAkun) - UC-02 (soft delete, administrator tidak boleh dihapus):
-- UPDATE akun
-- SET is_active = FALSE
-- WHERE id_akun = 'AKN004' AND peran <> 'administrator';
--
-- 3. cekBatasWaktu(waktuDitambahkan, peran) - UC-06 (batas 15 menit khusus karyawan):
-- SELECT (waktu_ditambahkan >= CURRENT_TIMESTAMP - INTERVAL '15 minutes') AS boleh_edit
-- FROM barang_masuk
-- WHERE id_barang = 'BRG001' AND penambah = 'AKN002';
