# Pemetaan 1-ke-1 UML & Audit Kepatuhan Ketat — HOMEY

Dokumen ini memetakan secara 1-ke-1 seluruh elemen pada 6 dokumen analis revisi terbaru (`docs/class diagram klp 4.pdf`, `docs/Final Sequence Diagram klp 4.pdf`, `docs/Use case diagram.pdf`, `docs/usecase spesifikasi klp 4 revisi.pdf`, `docs/usecase skenario klp 4 revisi.pdf`, dan `docs/db_inventaris_klp4_postgresql_revisi.sql`) ke kode implementasi di `backend/` dan `frontend/`.

---

## 1. Pemetaan Package Diagram (BCE Architecture)

| Package UML | Stereotype | Lokasi Folder Implementasi | Kelas / Modul |
| --- | --- | --- | --- |
| `Artifacts` | `<<entity>>` | `backend/app/Artifacts/` | `BaseEntity` (ABC), `Akun` (`Administrator`, `Karyawan`), `BarangMasuk` |
| `BusinessRules` | `<<control>>` | `backend/app/BusinessRules/` | `Sistem`, `StorageService`, `Exceptions` |
| `Interfaces` | `<<boundary>>` | `frontend/src/Interfaces/` | `HalamanLogin`, `HalamanResetPassword`, `Email`, `Beranda`, `HalamanKelolaAkun`, `HalamanDataBarang`, `FormTambahBarang`, `FormUbahBarang`, `HalamanRiwayat`, `Kamera`, `HalamanSebelumnya` |

> **Catatan `<<boundary>> Email`:** Pengiriman tautan reset kata sandi administrator (UC-04, SD hlm. 21) dikirim via Resend HTTP API ke email administrator terdaftar (`homeyadminbangau@gmail.com`) dengan token JWT sekali pakai berbatas 15 menit menuju boundary `Email` (`/email/reset-password`).

---

## 2. Pemetaan Paket `Artifacts` (`backend/app/Artifacts/`)

Hanya kelas turunan `BaseEntity` di paket `Artifacts` yang mengeksekusi raw SQL (`sqlalchemy.text()`) ke tabel `snake_case` PostgreSQL (`akun`, `barang_masuk`, `v_riwayat_barang`). Seluruh helper internal teknis (`_namaTabel`, `_idEntitas`, `_toDict`, `_fromRow`, `_cekKoneksi`, `_masihDalamBatasWaktu`, `_formatBarisRiwayat`) bersifat private/protected (`_`).

### 2.1 `<<entity>> Akun` (`backend/app/Artifacts/Akun.py`)
- **Atribut Terenkapsulasi (`-` private di UML → `_camelCase`):**
  `-idAkun`, `-namaLengkap`, `-namaPengguna`, `-kataSandi`, `-email`, `-peran`, `-tanggalDibuat` (ditambah `_isActive` sesuai kolom `is_active` pada `docs/db_inventaris_klp4_postgresql_revisi.sql` untuk soft delete UC-02).
- **Relasi Class Diagram:**
  - `Akun 1 --- 0..* BarangMasuk` (`menambah (penambah)`) → FK `fk_barang_penambah`
  - `Akun 1 --- 0..* BarangMasuk` (`mengubah (pengubah)`) → FK `fk_barang_pengubah`
- **Inheritance & Polymorphism (OOP):** Subkelas `Administrator(Akun)` & `Karyawan(Akun)` meng-override `bolehUbahBarang()`, `bolehHapusBarang()`, `bolehKelolaAkun()`, `bolehEksporLaporan()`.
- **Operasi UML Exact Match (`+` public, 10 operasi / 9 nama unik):**
  1. `+validasi(namaPengguna, kataSandi)`
  2. `+ambilDaftarAkun()`
  3. `+ambilDataAkun(idAkun)`
  4. `+cekNamaPengguna(namaPengguna)` & overload `+cekNamaPengguna(namaPengguna, idAkun)`
  5. `+cekEmail(email)`
  6. `+simpanAkunBaru(namaLengkap, namaPengguna, kataSandi, peran)`
  7. `+simpanPerubahan(idAkun, namaLengkap, namaPengguna)`
  8. `+simpanKataSandi(idAkun, kataSandi)`
  9. `+hapusAkun(idAkun)` (soft delete `is_active = FALSE`, menolak `peran = 'administrator'`)

### 2.2 `<<entity>> BarangMasuk` (`backend/app/Artifacts/BarangMasuk.py`)
- **Atribut Terenkapsulasi (`-` private di UML → `_camelCase`):**
  `-idBarang`, `-tanggalDiterima`, `-namaBarang`, `-kategori`, `-jumlah`, `-satuan`, `-pemasok`, `-catatan`, `-foto`, `-penambah`, `-waktuDitambahkan`, `-pengubah`, `-waktuDiubah`.
- **Operasi UML Exact Match (`+` public, 10 operasi / 9 nama unik):**
  1. `+simpanBarang(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, catatan, foto, penambah)`
  2. `+ambilDataBarang(idBarang)`
  3. `+ambilDaftarBarang()` *(default `nomorHalaman=1, batasPerHalaman=20`)*
  4. `+ambilSemuaBarang()`
  5. `+cariBarang(kataKunci, kategori, tanggal)` & overload `+cariBarang(tanggal)`
  6. `+simpanPerubahan(idBarang, namaBarang, kategori, jumlah, satuan, pemasok, catatan, foto, pengubah)` *(mendukung parameter opsional `tanggalDiterima=None` sesuai Sequence Diagram UC-06 hlm. 27 & 29)*
  7. `+hapusBarang(idBarang)`
  8. `+ambilRiwayat()` *(default `nomorHalaman=1, batasPerHalaman=20`)*
  9. `+cariRiwayat(tanggalAwal, tanggalAkhir)` *(default `nomorHalaman=1, batasPerHalaman=20`)*

---

## 3. Pemetaan Paket `BusinessRules` (`backend/app/BusinessRules/Sistem.py`)

Permukaan publik `<<control>> Sistem` memiliki tepat **29 nama metode publik unik (31 operasi UML termasuk overload `validasiData` ×2 dan `cariBarang` ×2)** — 100% cocok dengan `docs/class diagram klp 4.pdf` halaman 2 (`Control`) dengan **0 metode publik tambahan dan 0 pengurangan**:

| Kelompok Use Case | Metode Publik Exact UML pada `Sistem` (`+` public) |
| --- | --- |
| **UC-01 Login & Logout** | `+validasi(namaPengguna, kataSandi)`, `+keluar()`, `+akhiriSesi()` |
| **UC-02 Kelola Akun** | `+ambilDaftarAkun()`, `+ambilDataAkun(idAkun)`, `+validasiData(namaLengkap, namaPengguna, kataSandi, konfirmasiKataSandi)`, `+validasiAkun(namaLengkap, namaPengguna)`, `+validasiKataSandi(kataSandi, konfirmasiKataSandi)`, `+hapusAkun(idAkun)`, `+batalkan()` |
| **UC-03 Input Barang** | `+bukaKamera()`, `+validasiData(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, foto)`, `+simpanBarang(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, catatan, foto, penambah)`, `+batalkan()` |
| **UC-05 Lihat/Cari/Filter** | `+ambilDaftarBarang()`, `+ambilDataBarang(idBarang)`, `+ambilHalamanData(nomorHalaman)`, `+ambilRiwayatBarang()`, `+cariBarang(kataKunci, kategori, tanggal)` & overload `+cariBarang(tanggal)` |
| **UC-06 Ubah Barang** | `+cekHakAkses(idBarang, idPengguna, peran)`, `+cekBatasWaktu(waktuDitambahkan, peran)`, `+simpanPerubahan(idBarang, tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, catatan, foto, pengubah)`, `+batalkanPerubahan()` |
| **UC-07 Hapus Barang** | `+hapusDataBarang(idBarang)`, `+batalkan()` |
| **UC-08 Laporan Excel** | `+eksporLaporan()`, `+susunBerkas(daftarBarang)` |
| **UC-09 Riwayat Aktivitas** | `+ambilRiwayat()`, `+ambilSemuaRiwayat()`, `+ambilHalamanRiwayat(nomorHalaman)`, `+validasiTanggal(tanggalAwal, tanggalAkhir)`, `+cariRiwayat(tanggalAwal, tanggalAkhir)` |

> **Catatan Enkapsulasi Orkestrasi Pesan Data Sequence Diagram (`_` private):** Pada `docs/Final Sequence Diagram klp 4.pdf`, pesan dari Boundary menuju `Sistem` pada tambah akun (`10: data akun baru`, hlm. 7), ubah akun (`13: data akun terubah`, hlm. 8), ganti kata sandi (`10: kata sandi baru`, hlm. 9), dan reset password (`4: data email`, hlm. 21–22) tidak memiliki nama metode terpisah di `Control` pada Class Diagram. Seluruh orkestrasi tersebut dienkapsulasi sebagai metode private (`_simpanAkunBaru`, `_simpanPerubahanAkun`, `_simpanKataSandi`, `_kirimTautanReset`) yang memanggil metode UML `Sistem` (`validasiData`, `validasiAkun`, `validasiKataSandi`) dan entitas `Akun` (`cekNamaPengguna`, `simpanAkunBaru`, `simpanPerubahan`, `simpanKataSandi`, `cekEmail`).

---

## 4. Pemetaan Paket `Interfaces` (`frontend/src/Interfaces/`)

Seluruh 10 boundary UML memiliki nama file, nama fungsi/metode, dan nama parameter 100% persis `docs/class diagram klp 4.pdf` halaman 1 (0 helper non-UML di permukaan publik):

| Boundary UML | File Implementasi | Metode Exact UML (`+` public) |
| --- | --- | --- |
| `HalamanLogin` | `frontend/src/Interfaces/HalamanLogin.tsx` | `+tampil()`, `+tampilPesanKesalahan(pesan)`, `+inputKredensial(namaPengguna, kataSandi)`, `+klikMasuk()`, `+klikTautanReset()` |
| `HalamanResetPassword` | `frontend/src/Interfaces/HalamanResetPassword.tsx` | `+tampil()`, `+tampilkanKolomEmail()`, `+tampilPesanEmailTidakTerdaftar()`, `+inputEmail(email)`, `+klikKirim()`, `+klikKembali()` |
| `Email` | `frontend/src/Interfaces/Email.tsx` *(tujuan tautan email reset kata sandi UC-04)* | `+kirimTautanReset(email)`, `+bukaEmail()`, `+klikTautanReset()`, `+inputKataSandiBaru(kataSandi)`, `+klikSimpan()` |
| `Beranda` | `frontend/src/Interfaces/Beranda.tsx` | `+tampil(peran)`, `+tampilDataBaru(dataBarang)`, `+tampilRiwayat(daftarRiwayat, kataSandi)`, `+tampilHasil(daftarBarang, jumlahData)`, `+klikMenuBeranda()`, `+klikTautanTelusuri()`, `+klikKeluar()` |
| `HalamanKelolaAkun` | `frontend/src/Interfaces/HalamanKelolaAkun.tsx` | `+tampilDaftarAkun(daftarAkun)`, `+tampilFormTambahAkun()`, `+tampilFormUbahAkun(namaLengkap, namaPengguna)`, `+tampilFormGantiKataSandi()`, `+tampilKonfirmasiHapus(namaAkun)`, `+tampilPesanBerhasil()`, `+tampilPesanKesalahan(pesan)`, `+tutupDialog()`, `+klikMenuKelolaAkun()`, `+klikTambahAkun()`, `+inputDataAkun(namaLengkap, namaPengguna, kataSandi, konfirmasiKataSandi)`, `+klikSimpanAkun()`, `+klikUbah(idAkun)`, `+inputPerubahanAkun(namaLengkap, namaPengguna)`, `+klikSimpan()`, `+klikGantiKataSandi(idAkun)`, `+inputKataSandiBaru(kataSandi, konfirmasiKataSandi)`, `+klikHapus(idAkun)`, `+klikYaHapus()`, `+klikBatal()` |
| `HalamanDataBarang` | `frontend/src/Interfaces/HalamanDataBarang.tsx` | `+tampilKartuBarang(daftarBarang)`, `+tampilDaftarBarang(daftarBarang)`, `+tampilDaftarTanpaEdit(daftarBarang)`, `+tampilHalaman(daftarBarang, nomorHalaman)`, `+tampilHasil(daftarBarang, jumlahData)`, `+tampilBarangDiubah(dataBarang, pengubah, waktuDiubah)`, `+tampilKonfirmasiHapus(namaBarang, tanggalDiterima, jumlah)`, `+tampilPesanTidakDitemukan()`, `+tampilPesanKesalahan(pesan)`, `+tutupDialog()`, `+klikMenuDataBarang()`, `+klikTombolTambahBarang()`, `+inputKataKunci(kataKunci)`, `+pilihFilter(kategori, tanggal)`, `+klikNomorHalaman(nomorHalaman)`, `+klikEdit(idBarang)`, `+klikHapus(idBarang)`, `+klikYaHapus()`, `+klikBatal()` |
| `FormTambahBarang` | `frontend/src/Interfaces/FormTambahBarang.tsx` *(pop-up card dialog dari tombol Tambah Barang Masuk di `HalamanDataBarang`)* | `+tampilForm()`, `+tampilPesanKesalahan(pesan)`, `+tampilPratinjauFoto(foto)`, `+klikMenuTambahBarang()`, `+inputDataBarang(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, catatan)`, `+pilihFoto()`, `+pilihAmbilFoto()`, `+klikSimpan()`, `+klikBatal()` |
| `FormUbahBarang` | `frontend/src/Interfaces/FormUbahBarang.tsx` *(pop-up card dialog dari tombol Edit pada kartu di `HalamanDataBarang`)* | `+tampilForm(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, foto, catatan)`, `+tampilPesanBatasWaktu()`, `+tampilPesanKesalahan(pesan)`, `+inputPerubahanBarang(tanggalDiterima, namaBarang, kategori, jumlah, satuan, pemasok, catatan, foto)`, `+klikSimpan()`, `+klikBatal()` |
| `HalamanRiwayat` | `frontend/src/Interfaces/HalamanRiwayat.tsx` | `+tampilRiwayat(daftarRiwayat)`, `+tampilTabelRiwayat(daftarRiwayat)`, `+tampilSeluruhRiwayat(daftarRiwayat)`, `+tampilHalaman(daftarRiwayat, nomorHalaman)`, `+tampilHasil(hasilRiwayat, jumlahData)`, `+tampilPesanDataKosong()`, `+tampilPesanKesalahan(pesan)`, `+klikMenuRiwayat()`, `+klikEksporExcel()`, `+inputRentangTanggal(tanggalAwal, tanggalAkhir)`, `+klikTampilkan()`, `+klikTampilkanTanpaTanggal()`, `+klikNomorHalaman(nomorHalaman)`, `+klikSebelumnya()`, `+klikBerikutnya()`, `+unduhBerkas(berkas)`, `+operation()` |
| `Kamera` | `frontend/src/Interfaces/Kamera.ts` | `+buka()`, `+ambilFoto()`, `+klikSimpan()`, `+klikBatal()` |
| `HalamanSebelumnya` | `frontend/src/Interfaces/HalamanSebelumnya.ts` | `+tampil()` |

---

## 5. Kontrak Path & JSON API (`backend/app/schemas.py`, `backend/app/routers/*`, `frontend/src/services/ApiClient.ts`)

Seluruh **path endpoint API** menggunakan nama kelas & method UML (`Sistem`, `Akun`, `BarangMasuk`), dan seluruh **field request/response JSON**, parameter path, query string, serta form multipart menggunakan penamaan domain analis exact `camelCase`:

- **`<<control>> Sistem` (`/api/Sistem/*`):**
  - `POST /api/Sistem/validasi` → Request: `{ namaPengguna, kataSandi }` | Response: `{ pesan, accessToken, tokenType, akun }`
  - `POST /api/Sistem/keluar` → Response: `{ pesan }`
  - `GET /api/Sistem/akunAktif` → Response: `{ idAkun, namaLengkap, namaPengguna, email, peran, isActive, tanggalDibuat }`
  - `POST /api/Sistem/kirimTautanReset` → Request: `{ email }` | Response: `{ pesan, email, simulasiTautan }`
  - `GET /api/Sistem/ambilRiwayat?tanggalAwal&tanggalAkhir&semua&nomorHalaman&batasPerHalaman` → `{ daftarRiwayat, jumlahData, nomorHalaman, batasPerHalaman, jumlahHalaman, pesan }`
  - `GET /api/Sistem/eksporLaporan` → Unduhan `.xlsx` berisi seluruh baris barang masuk (6 kolom: `Tanggal`, `Nama barang`, `Kategori`, `Jumlah`, `Pemasok/Pengirim`, `Diinput oleh`).
- **`<<entity>> Akun` (`/api/Akun/*`, Khusus Administrator):**
  - `GET /api/Akun`, `GET /api/Akun/{idAkun}` → `AkunResponse`
  - `POST /api/Akun` → `{ namaLengkap, namaPengguna, kataSandi, konfirmasiKataSandi }`
  - `PUT /api/Akun/{idAkun}` → `{ namaLengkap, namaPengguna }`
  - `PUT /api/Akun/{idAkun}/kataSandi` → `{ kataSandi, konfirmasiKataSandi }`
  - `DELETE /api/Akun/{idAkun}` → `{ pesan }`
- **`<<entity>> BarangMasuk` (`/api/BarangMasuk/*`):**
  - `GET /api/BarangMasuk?kataKunci&kategori&tanggal&sumber&nomorHalaman&batasPerHalaman` → `{ daftarBarang, jumlahData, nomorHalaman, batasPerHalaman, jumlahHalaman, pesan }`
  - `GET /api/BarangMasuk/{idBarang}` → `BarangMasukResponse` (`idBarang`, `tanggalDiterima`, `namaBarang`, `kategori`, `jumlah`, `satuan`, `pemasok`, `catatan`, `foto`, `penambah`, `namaPenambah`, `waktuDitambahkan`, `pengubah`, `namaPengubah`, `waktuDiubah`, `bolehUbah`, `bolehHapus`)
  - `POST /api/BarangMasuk` & `PUT /api/BarangMasuk/{idBarang}` → Multipart form: `tanggalDiterima`, `namaBarang`, `kategori`, `kategoriLainnya`, `jumlah`, `satuan`, `satuanLainnya`, `pemasok`, `catatan`, `foto`
  - `DELETE /api/BarangMasuk/{idBarang}` → `{ pesan }`
