# Product Requirements Document (PRD)

## Sistem Penerimaan Barang Masuk — HOMEY

**Versi:** 2.1 (Final — Terkunci Sesuai Spesifikasi Analis & Standar OOP RPLBO)

**Target Penggunaan:** Referensi utama *AI-assisted coding* di Google Antigravity

**Sumber Kebenaran Mutlak:**  

1. `docs/usecase-spesifikasi.pdf` (Use Case Specification UC-01 s.d. UC-09)

2. `docs/usecase-skenario.pdf` (Use Case Skenario & Tabel Data Simulasi)

3. `docs/db_inventaris_klp4_postgresql_revisi.sql` (Skema PostgreSQL)

4. `docs/HOMEY_revisi.html` (Referensi UI, Palet Warna, & Perilaku Interaksi)

## 1. Ringkasan Produk & Batasan Lingkup

**HOMEY** adalah aplikasi web untuk pencatatan, pemantauan, pencarian, pengelolaan, dan pelaporan data penerimaan barang masuk beserta bukti foto.

### Aturan Keras Lingkup (Wajib Dipatuhi)

* **Tidak boleh menambah fitur/tabel di luar spesifikasi analis** (dilarang menambah modul barang keluar, stok opname, manajemen pemasok terpisah, atau registrasi mandiri).

* **Hanya 2 peran pengguna:** `administrator` dan `karyawan` (dilarang menggunakan istilah `admin`/`petugas`).

* **Akun `administrator` didaftarkan lewat *hardcode*** bersama emailnya (`homeyadminbangau@gmail.com`). Registrasi lewat sistem hanya dilakukan oleh administrator dan otomatis membuat akun berperan `karyawan`.

| Peran (`peran`) | Hak Akses Utama |
| ----- | ----- |
| **`administrator`** | Login/Logout, Reset Password via email (tanpa login), Registrasi & Kelola Akun karyawan, Input Barang Masuk, Lihat/Cari/Filter Barang, Ubah & Hapus **semua** data barang (tanpa batas waktu), Lihat Riwayat, Ekspor Laporan Excel (`.xlsx`). |
| **`karyawan`** | Login/Logout, Input Barang Masuk, Lihat/Cari/Filter Barang, Ubah data barang **milik sendiri** (maksimal **15 menit** sejak ditambahkan), Hapus data barang **milik sendiri**, Lihat Riwayat (tanpa tombol ekspor Excel & tanpa menu Kelola Akun). |

## 2. Tech Stack & Alur Kerja Skill Antigravity

### Backend (`backend/`)

* **Framework:** FastAPI + Uvicorn + Pydantic

* **Database:** PostgreSQL (`db_barang_masuk`)

* **Akses Data:** **Raw SQL** menggunakan SQLAlchemy `text()` + `psycopg` (tanpa ORM migration; struktur tabel wajib 100% mengikuti `docs/db_inventaris_klp4_postgresql_revisi.sql`).

* **Keamanan & Utilitas:**

  * Autentikasi kata sandi menggunakan PostgreSQL `pgcrypto` (`crypt()` + `gen_salt('bf')`) dengan sesi/token (JWT atau *httpOnly cookie*).

  * `python-multipart` untuk unggah foto barang (maksimal 1 file, `<= 2 MB`, disimpan di folder lokal server `uploads/`).

  * `openpyxl` untuk menyusun berkas laporan Excel (`.xlsx`).

### Frontend (`frontend/`)

* **Framework:** React + TypeScript + Vite

* **Styling & Komponen:** Tailwind CSS + `shadcn/ui`

* **Identitas Visual HOMEY (Terkunci dari `docs/HOMEY_revisi.html`):**

  * **Palet Warna:** Primary Dark `#2D3E30`, Sage Accent `#9FB291`, Soft Sage `#CBD3BC` / `#E3E8D3`, Cream Background `#F7F4EC`, Surface `#FAF7EF`, Muted Text `#66775F`, Danger `#a3452f`.

  * **Tipografi:** `Fraunces` (Heading & Logo) dan `Figtree` (Body & UI).

### Aturan Penggunaan Skill Antigravity (`ui-ux-pro-max` + `unslop`)

Jalankan kedua *skill* secara **berurutan** (bukan bersamaan dalam satu prompt) agar tidak saling bentrok:

1. **Tahap Build Awal — `/ui-ux-pro-max`:**

   * Gunakan untuk membangun sistem desain, komponen `shadcn/ui`, *layout* responsif, dan hierarki visual untuk seluruh halaman HOMEY.

   * **Batasan:** Tetap kunci palet *sage-cream* HOMEY (`#2D3E30`, `#9FB291`, `#F7F4EC`), tipografi `Fraunces` + `Figtree`, dan seluruh elemen GUI wajib dari spesifikasi analis.

2. **Tahap Audit & Pemolesan — `/unslop`:**

   * Jalankan **setelah** aplikasi berjalan di `localhost` dan seluruh fungsionalitas UC-01 s.d. UC-09 berfungsi.

   * Gunakan untuk mengaudit visual tiap halaman, menghilangkan pola generik khas AI (*card* berlebihan, *spacing* monoton, kontras tombol aksi lemah), tanpa mengubah alur, label tombol, atau aturan validasi analis.

## 3. Arsitektur OOP — Pola BCE (*Boundary–Control–Entity*)

Karena proyek ini ditujukan untuk mata kuliah **Rekayasa Perangkat Lunak Berbasis Objek (RPLBO)**, struktur kode **wajib** dipetakan 1-ke-1 dengan 3 *package* pada *Package Diagram*, *Class Diagram*, dan *Sequence Diagram*.

### Pemetaan Package ke Folder Kode

| Package Diagram | Folder Implementasi | Tanggung Jawab Kelas |
| ----- | ----- | ----- |
| **`Artifacts`** (`<<entity>>`) | `backend/app/artifacts/` | Kelas Python `BaseEntity` (abstrak), `Akun`, `Administrator`, `Karyawan`, dan `BarangMasuk`. Hanya kelas di folder ini yang boleh mengeksekusi *raw SQL* ke PostgreSQL. |
| **`BusinessRules`** (`<<control>>`) | `backend/app/business_rules/` | Kelas Python `Sistem` yang memegang seluruh logika bisnis, validasi input, pengecekan hak akses, batas waktu 15 menit, dan penyusunan berkas Excel. |
| **`Interfaces`** (`<<boundary>>`) | `frontend/src/interfaces/` | Halaman antarmuka React TypeScript dengan nama file sesuai *Class Diagram* (`HalamanLogin.tsx`, `HalamanResetPassword.tsx`, `Beranda.tsx`, `HalamanKelolaAkun.tsx`, `FormTambahBarang.tsx`, `FormUbahBarang.tsx`, `HalamanDataBarang.tsx`, `HalamanRiwayat.tsx`), dibantu kelas `ApiClient` berbasis `class` di `frontend/src/services/ApiClient.ts`. |

### Penerapan Wajib 4 Pilar OOP di Backend

1. **Abstraction:** Buat *Abstract Base Class* `BaseEntity(ABC)` di `backend/app/artifacts/base_entity.py` yang mendefinisikan kontrak dasar koneksi & operasi entitas, lalu diwarisi oleh `Akun` dan `BarangMasuk`.
2. **Encapsulation:** Seluruh atribut data pada `Akun` (`_id_akun`, `_nama_lengkap`, `_nama_pengguna`, `_kata_sandi`, `_email`, `_peran`, `_is_active`, `_tanggal_dibuat`) dan `BarangMasuk` (`_id_barang`, `_tanggal_diterima`, `_nama_barang`, dll.) wajib bersifat *protected/private* (`_prefix`) dan diakses melalui `@property` atau metode resmi kelas (seperti `to_dict()` yang tidak pernah membocorkan `_kata_sandi`).
3. **Inheritance:** Turunkan kelas `Akun` menjadi dua subkelas konkret: `Administrator(Akun)` dan `Karyawan(Akun)` di lapisan logika Python (tetap dipetakan ke 1 tabel `akun` di PostgreSQL menggunakan kolom `peran`).
4. **Polymorphism:** Kedua subkelas `Administrator` dan `Karyawan` meng-*override* metode hak akses yang sama secara polimorfik:
   * `boleh_ubah_barang(barang: BarangMasuk) -> bool`: `Administrator` selalu mengembalikan `True`; `Karyawan` memeriksa `barang.penambah == self.id_akun` **dan** selisih waktu `< 15 menit` sejak `waktu_ditambahkan`.
   * `boleh_hapus_barang(barang: BarangMasuk) -> bool`: `Administrator` selalu `True`; `Karyawan` hanya `True` jika `barang.penambah == self.id_akun`.
   * `boleh_kelola_akun() -> bool` dan `boleh_ekspor_laporan() -> bool`: `Administrator` mengembalikan `True`, `Karyawan` mengembalikan `False`.

### Guardrail Anti-Prosedural untuk Antigravity (WAJIB)

* **DILARANG** menulis query SQL (`text("SELECT ...")`) secara langsung di dalam fungsi *router* FastAPI (`routes/`).
* *Router* FastAPI (`backend/app/routes/`) hanya boleh berperan sebagai ***thin HTTP adapter***: menerima *request* HTTP, memanggil metode pada instance objek `Sistem` (`backend/app/business_rules/sistem.py`), lalu mengembalikan *response* JSON/File.
* Seluruh nama metode pada `Sistem`, `Akun`, dan `BarangMasuk` wajib konsisten dengan *Class Diagram* dan *Sequence Diagram* (contoh: `validasi`, `ambil_daftar_akun`, `cek_nama_pengguna`, `simpan_akun_baru`, `simpan_barang`, `cek_batas_waktu`, `ekspor_laporan`, `susun_berkas`).

## 4. Skema Database (PostgreSQL — Raw SQL)

Wajib menggunakan tepat **2 tabel** dan **1 view** sesuai *Class Diagram* dan `docs/db_inventaris_klp4_postgresql_revisi.sql`:

1. **Tabel `akun`** (`<<entity>> Akun`)

   * Kolom: `id_akun` (PK), `nama_lengkap` (NOT NULL), `nama_pengguna` (NOT NULL, UNIQUE, *case-sensitive*), `kata_sandi` (NOT NULL, hash bcrypt), `email` (UNIQUE, wajib untuk administrator, boleh NULL untuk karyawan), `peran` (`'administrator'` | `'karyawan'`, default `'karyawan'`), `is_active` (BOOLEAN, default `TRUE`), `tanggal_dibuat` (TIMESTAMP).

   * **Aturan Hapus Akun (UC-02):** Gunakan *soft delete* (`UPDATE akun SET is_active = FALSE WHERE id_akun = :id AND peran <> 'administrator'`). Akun nonaktif tidak bisa login lagi, namun data barang yang pernah ditambahkan tetap tersimpan utuh.

2. **Tabel `barang_masuk`** (`<<entity>> BarangMasuk`)

   * Kolom: `id_barang` (PK), `tanggal_diterima` (DATE, NOT NULL), `nama_barang` (NOT NULL), `kategori` (NOT NULL), `jumlah` (`INTEGER NOT NULL CHECK (jumlah > 0)`), `satuan` (NOT NULL), `pemasok` (NOT NULL), `catatan` (TEXT, opsional), `foto` (VARCHAR(255), **NOT NULL**), `penambah` (FK -> `akun.id_akun`, `ON DELETE SET NULL`), `waktu_ditambahkan` (TIMESTAMP), `pengubah` (FK -> `akun.id_akun`, `ON DELETE SET NULL`), `waktu_diubah` (TIMESTAMP).

   * **Indeks:** `tanggal_diterima`, `kategori`, `nama_barang`, `pemasok`.

3. **View `v_riwayat_barang`**

   * Menggunakan `LEFT JOIN` ke tabel `akun` untuk menampilkan `nama_penambah` (`COALESCE(a1.nama_lengkap, 'Akun Terhapus')`) dan `nama_pengubah`, diurutkan `tanggal_diterima DESC, waktu_ditambahkan DESC`.

## 5. Spesifikasi Fungsional Presisi (UC-01 s.d. UC-09)

### UC-01: Login & Logout

* **GUI Halaman Login:** Logo HOMEY, kolom `Nama pengguna`, kolom `Kata sandi` (dilengkapi **tombol ikon mata** *show/hide*), tombol `Masuk`, keterangan *"Karyawan lupa kata sandi? Hubungi administrator"*, dan tautan `Reset kata sandi` (khusus administrator).

* **Validasi:**

  * **E1 (Kolom kosong):** Tolak login, tampilkan pesan *"Kolom wajib diisi"*.

  * **E2 (Data tidak sesuai):** Pemeriksaan `nama_pengguna` dan `kata_sandi` bersifat ***case-sensitive*** (`rina#2026` harus ditolak untuk `Rina#2026`) dan hanya mengizinkan `is_active = TRUE`. Jika gagal, tampilkan *"Nama pengguna atau kata sandi tidak sesuai"*.

* **A1 (Karyawan lupa kata sandi):** Karyawan menghubungi administrator di luar sistem; administrator mengganti sandinya lewat UC-02.

* **A2 (Administrator lupa kata sandi):** Klik tautan `Reset kata sandi` -> arahkan ke UC-04 tanpa login.

* **A3 (Logout):** Tombol `Keluar` tersedia di menu navigasi setiap halaman setelah login. Mengakhiri sesi, mengarahkan ke halaman Login, dan mengunci seluruh menu lain sampai login kembali.

### UC-02: Registrasi dan Kelola Akun (Khusus Administrator)

* **Proteksi Akses:** Karyawan tidak melihat menu `Kelola Akun`; backend wajib mengembalikan `403 Forbidden` jika diakses selain `administrator`.

* **GUI Halaman Kelola Akun:** Tabel akun berisi kolom **Nama, Nama pengguna, Peran, Tanggal dibuat**, dan tombol `+ Tambah Akun`.

  * Baris akun `karyawan`: memiliki tombol `Ubah`, `Ganti Kata Sandi`, dan `Hapus`.

  * Baris akun `administrator`: **tidak memiliki tombol aksi apa pun** dan tidak dapat dihapus.

* **Tambah Akun (Modal Dialog `Tambah Akun Baru`):** Input Nama lengkap, Nama pengguna, Kata sandi, Konfirmasi kata sandi (semua kolom sandi dilengkapi **ikon mata**). Peran otomatis `karyawan`. Tombol: `Batal` (A1) dan `Simpan Akun`.

  * **E1:** Tolak jika ada kolom kosong, kata sandi `< 8` karakter, kata sandi tidak cocok dengan konfirmasi, atau `nama_pengguna` sudah dipakai.

* **Ubah Akun (Modal Dialog `Ubah Akun`):** Terisi otomatis data saat ini (Nama lengkap, Nama pengguna). Tombol: `Batal` (A1) dan `Simpan`. Validasi wajib diisi & keunikan `nama_pengguna` (E2).

* **Ganti Kata Sandi (Modal Dialog `Ganti Kata Sandi`):** Input Kata sandi baru + Konfirmasi kata sandi (keduanya dengan **ikon mata**), minimal 8 karakter, harus cocok (E3). Tombol: `Batal` (A1) dan `Simpan`. Tampilkan pesan berhasil setelah disimpan.

* **Hapus Akun (Modal Dialog `Hapus akun ini?`):** Memuat nama akun dan peringatan *"Akun tidak bisa login lagi, sedangkan data barang yang pernah ditambahkan tetap tersimpan."* Tombol: `Batal` (A2) dan `Ya, hapus akun`. Jika gagal karena gangguan sistem (E4), tampilkan pesan kesalahan dan akun tetap tersimpan.

### UC-03: Input Barang Masuk (Administrator & Karyawan)

* **Akses:** Melalui menu navigasi `Tambah Barang Masuk` atau tombol `Tambah Barang Masuk` di halaman Data Barang Masuk.

* **Formulir (`Formulir Tambah Barang Masuk`):**

  * `Tanggal diterima` (wajib)

  * `Nama barang` (wajib)

  * `Kategori` (wajib): dropdown `Belanjaan`, `Paket`, `dan lainnya` (jika memilih `dan lainnya`, muncul kolom ketik manual yang wajib diisi)

  * `Jumlah` (wajib): **bilangan bulat positif (`int > 0`)**

  * `Satuan` (wajib): dropdown `liter`, `unit`, `gram`, `kilogram`, `buah`, `dan lainnya` (jika memilih `dan lainnya`, muncul kolom ketik manual yang wajib diisi)

  * `Pemasok atau pengirim` (wajib)

  * `Catatan` (opsional)

  * `Foto barang` (wajib): opsi **Pilih foto** dan **Ambil foto** (kamera / `A1`), tampilkan pratinjau foto di formulir, maksimal **1 foto**, ukuran maksimal **2 MB**.

* **Aksi & Validasi:**

  * **A2 (Batal):** Kembali ke halaman sebelumnya (`HalamanSebelumnya`) tanpa menyimpan data.

  * **E1 (Data tidak valid):** Tolak jika kolom wajib kosong, foto belum dipilih, ukuran foto `> 2 MB`, atau jumlah bukan angka / `<= 0` / bukan bilangan bulat.

  * **Sukses:** Simpan data beserta `penambah`, lalu tampilkan data baru di **Beranda** dengan keterangan `Ditambahkan oleh [Nama]`.

### UC-04: Reset Password (Khusus Administrator, Tanpa Login)

* **Aturan Keras:** Use case ini **tidak memerlukan login** (bukan `<<include>>` Login). Sistem HOMEY **tidak menyediakan formulir pengisian kata sandi baru**; pengisian dan penyimpanan kata sandi baru dilakukan pada halaman sistem email di luar HOMEY.

* **GUI Halaman Reset Kata Sandi:** Logo HOMEY, kolom `Email`, tombol `Kirim`, dan tombol/tautan `Kembali ke halaman login`.

* **Alur & Exception:** Sistem memeriksa email ke entitas `Akun` (`cekEmail`). Jika tidak terdaftar (**E1**), tampilkan pesan *"Email tidak terdaftar"* dan jangan kirim tautan. Jika terdaftar, kirim tautan reset ke email administrator dan tampilkan notifikasi sukses.

### UC-05: Lihat, Cari, dan Filter Data Penerimaan Barang

* **Aturan Tampilan:** Maksimal **20 barang per halaman (grid 4×5)** dengan pagination (`Sebelumnya`, nomor halaman, `Berikutnya` — **A2**).

* **Beranda (A1):** Menampilkan seluruh riwayat kartu barang dikelompokkan per tanggal tanpa kolom pencarian, dilengkapi tautan `Telusuri per tanggal` untuk menyaring kartu berdasarkan tanggal langsung di Beranda.

* **Halaman Data Barang Masuk (Basic Flow):** Menampilkan kartu barang dikelompokkan per tanggal (foto, nama barang, kategori, jumlah + satuan, pemasok, keterangan waktu `Ditambahkan oleh [Nama]`, dan `Diubah oleh [Nama]` jika pernah diubah), disertai:

  * Kolom pencarian `Cari barang` (mencari berdasarkan **nama barang atau pemasok**)

  * Filter `Kategori` (`Semua`, `Belanjaan`, `Paket`, `dan lainnya`)

  * Filter `Tanggal`

  * Informasi jumlah data ditemukan (misal `20 dari 58 data`) atau pesan *"Data tidak ditemukan"* (**E1**).

### UC-06: Ubah Data Barang Masuk

* **Hak Akses Tombol `Edit`:**

  * `administrator`: tampil pada **semua** kartu barang tanpa batas waktu.

  * `karyawan`: hanya tampil pada kartu yang ditambahkan dirinya sendiri **dan** usianya `< 15 menit` sejak `waktu_ditambahkan` (batas waktu dihitung dari waktu pertama kali ditambahkan dan **tidak diperpanjang** oleh perubahan).

* **Formulir:** Menggunakan formulir yang sama dengan Tambah Barang Masuk, terisi otomatis data saat ini.

* **A1 (Batal):** Membatalkan perubahan dan kembali ke halaman Data Barang Masuk.

* **E1 (Data tidak valid):** Menampilkan pesan kesalahan dan **formulir tetap terbuka**.

* **E2 (Batas waktu terlewati):** Jika karyawan menekan `Simpan` setelah `> 15 menit` sejak `waktu_ditambahkan`, backend & frontend menolak perubahan, menampilkan pesan *"Batas waktu perubahan 15 menit sudah terlewati"*, data tetap semula, dan kembali ke Data Barang Masuk tanpa tombol `Edit` pada kartu tersebut.

* **Sukses:** Memperbarui data + `pengubah` + `waktu_diubah`, dan menampilkan keterangan `Diubah oleh [Nama]` pada kartu.

### UC-07: Hapus Data Barang Masuk

* **Hak Akses Tombol `Hapus`:** `administrator` dapat menghapus semua data; `karyawan` hanya dapat menghapus data miliknya sendiri.

* **Dialog Konfirmasi (`Hapus data ini?`):** Memuat nama barang, tanggal diterima, jumlah + satuan, dan peringatan *"Data tidak bisa dikembalikan."* Tombol: `Batal` (**A1**) dan `Ya, hapus`.

* **E1 (Penghapusan gagal):** Tampilkan pesan kesalahan karena gangguan sistem dan data tetap tersimpan.

### UC-08: Laporan Penerimaan Barang (Khusus Administrator)

* **Proteksi & GUI:** Tombol `Ekspor ke Excel (.xlsx)` di kanan atas halaman **Riwayat Barang Masuk** (tidak tampil bagi karyawan; backend mengembalikan `403 Forbidden` jika diakses karyawan).

* **Perilaku:** Menyusun dan mengunduh berkas `.xlsx` berisi **seluruh data barang masuk dari semua halaman** (bukan hanya 20 data pada halaman aktif).

* **Exception:**

  * **E1 (Data kosong):** Tampilkan pesan *"Data tidak tersedia"*.

  * **E2 (Berkas gagal disusun):** Tampilkan pesan kesalahan saat menyusun berkas.

### UC-09: Riwayat Aktivitas (Administrator & Karyawan)

* **Tampilan:** Bersifat ***read-only*** (tidak bisa diubah). Tabel dikelompokkan per tanggal dengan 6 kolom: **Tanggal, Nama barang, Kategori, Jumlah, Pemasok/Pengirim, Diinput oleh**. Maksimal **20 data per halaman** dengan pagination (**A2**).

* **Filter Rentang Tanggal:** Input `Dari tanggal`, `Sampai tanggal`, dan tombol `Tampilkan`.

  * **A1 (Tanpa rentang tanggal):** Jika kedua kolom kosong lalu klik `Tampilkan`, tampilkan seluruh riwayat.

  * **E1 (Tanggal tidak valid):** Jika `Sampai tanggal < Dari tanggal`, tolak dan tampilkan pesan *"Tanggal akhir lebih awal dari tanggal awal"*.

  * **E2 (Data tidak ditemukan):** Jika tidak ada data pada rentang tersebut, tampilkan pesan *"Data tidak ditemukan"*.

## 6. Kontrak Endpoint API (Backend FastAPI)

| Modul | Method & Endpoint | Deskripsi & Aturan Wajib |
| ----- | ----- | ----- |
| **Auth** | `POST /api/auth/login` | Validasi `nama_pengguna` & `kata_sandi` (*case-sensitive*, `is_active = TRUE`). |
|  | `POST /api/auth/logout` | Akhiri sesi pengguna. |
|  | `GET /api/auth/me` | Ambil profil & peran pengguna aktif. |
|  | `POST /api/auth/reset-password` | Cek email administrator (`cekEmail`), kirim tautan reset (tanpa login). |
| **Akun** *(Admin Only)* | `GET /api/akun` | Daftar akun aktif (`nama_lengkap`, `nama_pengguna`, `peran`, `tanggal_dibuat`). |
|  | `POST /api/akun` | Tambah akun `karyawan` (validasi lengkap, sandi min 8 karakter, hash bcrypt). |
|  | `PUT /api/akun/{id_akun}` | Ubah `nama_lengkap` & `nama_pengguna` karyawan. |
|  | `PUT /api/akun/{id_akun}/password` | Ganti kata sandi karyawan (min 8 karakter). |
|  | `DELETE /api/akun/{id_akun}` | *Soft delete* (`is_active = FALSE`); tolak jika peran `administrator`. |
| **Barang** | `GET /api/barang` | Daftar barang (`q`, `kategori`, `tanggal`, `page`, `limit=20`). |
|  | `GET /api/barang/{id_barang}` | Detail 1 barang untuk pra-isi Form Ubah. |
|  | `POST /api/barang` | Tambah barang (`multipart/form-data`, foto wajib `<= 2 MB`, `jumlah` int `> 0`). |
|  | `PUT /api/barang/{id_barang}` | Ubah barang (cek hak akses + batas waktu 15 menit khusus karyawan). |
|  | `DELETE /api/barang/{id_barang}` | Hapus barang (cek hak akses: admin semua, karyawan milik sendiri). |
| **Riwayat** | `GET /api/riwayat` | Tabel riwayat *read-only* (`tanggal_awal`, `tanggal_akhir`, `page`, `limit=20`). |
| **Laporan** *(Admin Only)* | `GET /api/laporan/excel` | Ekspor **seluruh** data barang masuk ke `.xlsx`. |

## 7. Data Simulasi & Kriteria Penerimaan (*Acceptance Criteria*)

### Data Simulasi Standar (Sesuai Skenario Analis)

* **Administrator:** Andi Pratama (`admin` / `Admin#2026`, email: `homeyadminbangau@gmail.com`)

* **Karyawan:** Rina (`rina` / `Rina#2026`), Budi (`budi` / `Budi#2026`), Sari (`sari` / `Sari#2026`)

* **Contoh Barang:** Susu UHT Full Cream (`Belanjaan`, `12 liter`, `Toko Segar Jaya`, `2026-10-24`), Biji Kopi Arabika (`2 unit`), Gelas Cup 12 oz (`3 unit`), Gula Pasir (`7 unit`), serta total 58 data simulasi untuk menguji pagination 20 data/halaman.

### Kriteria Penerimaan Wajib

1. Login menolak kata sandi dengan huruf besar/kecil berbeda (`rina#2026` gagal untuk `Rina#2026`).

2. Karyawan tidak melihat menu `Kelola Akun` maupun tombol `Ekspor ke Excel`, dan backend mengembalikan `403 Forbidden` jika diakses langsung.

3. Penghapusan akun karyawan yang sudah pernah menginput barang berhasil tanpa *foreign key error*, akun tidak bisa login lagi, dan data barangnya tetap tampil di Beranda/Riwayat.

4. Halaman Reset Password tidak menyediakan form kata sandi baru dan dapat diakses tanpa login.

5. Upload foto `> 2 MB`, tanpa foto, atau `jumlah` bukan bilangan bulat positif ditolak dengan pesan error sesuai spesifikasi.

6. Karyawan tidak dapat menyimpan perubahan barang yang usianya `> 15 menit` sejak `waktu_ditambahkan`, sedangkan Administrator tetap bisa.

7. Ekspor Excel mengunduh seluruh baris data dari database (semua halaman), bukan hanya 20 baris di halaman aktif.

8. Backend menerapkan arsitektur OOP BCE (`artifacts/`, `business_rules/`, `routes/` tipis tanpa SQL langsung) dan memenuhi 4 pilar OOP (*Abstraction*, *Encapsulation*, *Inheritance*, *Polymorphism*).

9. Seluruh halaman frontend sudah dibangun menggunakan `/ui-ux-pro-max` dan diaudit visualnya menggunakan `/unslop` tanpa mengubah aturan fungsional di atas.