# Redesign & Bug Fixes: Halaqah, Muhafidz, dan Santri

- **Tanggal:** 2026-12-30
- **Arsitektur disetujui:** Opsi A (3 halaman mandiri yang saling terhubung: **Kelola Muhafidz**, **Halaqah & Sesi**, **Kelola Santri**) + Pendekatan 1 (*Inline-First + Slide-over Drawer*)
- **Referensi desain FigCraft:** `/home/muharits/Documents/ArtCraft/Agents/FigCraft/halaqah-muhafidz-santri-redesign.figcraft`
- **Prinsip konsistensi:** Mengikuti `DESIGN.md` (*The Quiet Classroom*) dan pola halaman lain di `HalaqahId` — token warna semantik Tailwind (`bg-background`, `bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`, `text-primary`), dukungan penuh mode terang & gelap, ikon `lucide-react` saja, terminologi dinamis `<Term code="..." />` / `useTerminology(...)`, `PermissionGate`, serta menjaga kompatibilitas semua rute dan helper yang diuji.

## 1. Peningkatan Backend (`halaqahid-be`)
1. **Halaqah `jenis` (`TAHFIDZ | BACAAN | INTENSIF`) writable:**
   - Ditambahkan pada `CreateHalaqahDto`, `UpdateHalaqahDto`, validator (`validateCreateHalaqah` / `validateUpdateHalaqah`), service, dan repository (default `"TAHFIDZ"` saat create jika kosong).
2. **Relasi `level` & biodata santri lengkap:**
   - `halaqah.repository.ts` (`listInclude` & `detailInclude`) dan `halaqah.mapper.ts` kini menyertakan `id_level`, `level` (beserta `program`), `jenis_kelamin`, `tanggal_lahir`, `tempat_lahir`, `alamat`, `negara_asal`, `catatan_khusus`, dan `created_at` secara null-safe.
   - `santri.repository.ts` menyertakan `level: { include: { program: true } }` pada `getAllSantri`, `getSantriById`, dan `updateSantri`.
3. **Status & tanggal daftar Muhafiz:**
   - `muhafiz.repository.ts` (`muhafizListSelect`) kini menyertakan `status: true` dan `created_at: true`.

## 2. Navigasi, Rute & Komponen Bersama (`HalaqahId`)
1. **Rute & navigasi Kepala/Admin untuk Kelola Santri:**
   - Menambahkan rute `/kepala-muhafidz/santri` pada `src/routes/kepala.tsx` dan item navigasi `Kelola Santri` di `kepala-lembaga` pada `src/config/navigation.ts` (permission `santri:view-all`), sambil mempertahankan `/muhafidz/santri` tetap ter-scope ke halaqah muhafiz terkait.
2. **Perbaikan backdrop `SheetOverlay`:**
   - Mengubah `bg-background` menjadi `bg-black/50` pada `src/components/ui/sheet.tsx` agar konsisten dengan `DialogOverlay`.
3. **Tipe domain & fitur:**
   - Memperbarui tipe `Santri`, `Halaqah`, dan `Muhafiz` (termasuk `halaqah_assignments` terstruktur dengan peran per halaqah).

## 3. Redesign & Perbaikan Bug per Fitur

### A. Santri (`src/features/santri`)
- Memisahkan `isLoading` (query) dari `isSubmitting`/`isDeleting` (mutasi) di `useSantri`.
- Menghapus `window.confirm()` untuk hapus santri dan menggantinya dengan `AlertDialog`.
- Mengganti duplikasi tab `SantriDetailModal` + `SantriModal` menjadi satu **`SantriDetailDrawer`** (`Sheet`) dengan 4 tab:
  1. **Profil & Biodata** (mode baca + toggle edit inline lengkap dengan `id_level` dan biodata).
  2. **Data Wali** (form tambah/edit inline di dalam drawer, hapus dengan `AlertDialog`, tanpa nested modal).
  3. **Riwayat Halaqah** (terhubung ke `PindahHalaqahDialog` resmi).
  4. **Riwayat Akademik** (termasuk form inline `+ Naik Level` yang terhubung ke `useNaikLevel`).
- Menyederhanakan `SantriModal` untuk **Tambah Santri Baru** dengan grup biodata opsional dan perbaikan `onOpenChange`.
- Menambahkan summary strip tenang, filter Halaqah (khusus admin), Level, Target, dan Status di `KelolaSantriPage`, serta tampilan kartu responsif untuk mobile.

### B. Halaqah & Sesi (`src/features/halaqah`)
- Menambahkan field `jenis` pada `HalaqahForm`, memperbaiki `htmlFor` checkbox sesi, menghapus nested `HalaqahMuhafizManager` dari modal edit, dan mengganti ikon FontAwesome ke `lucide-react`.
- Merefaktor `HalaqahMuhafizManager` menjadi **inline assign bar** (pilih muhafiz + peran + tambah) dengan ubah peran inline dan konfirmasi hapus `AlertDialog`.
- Meningkatkan `HalaqahListPanel` dengan filter `Jenis` chips, badge jenis, jumlah sesi, dan indikator peringatan jika belum ada muhafiz (mempertahankan ekspor `selectPrimaryMuhafiz`).
- Mengubah `SantriListPanel` menjadi panel detail 3 tab: **Anggota Santri** (membuka `SantriDetailDrawer` & `PindahHalaqahDialog` resmi — memperbaiki bypass `updateSantri`), **Tim Muhafidz** (inline), dan **Jadwal Sesi**.
- Memperbaiki `KelolaSesiPage` agar tidak memanggil `useHalaqahManagement()` penuh, menambahkan `PermissionGate`, dan menampilkan kolom **Hari Aktif** di `SesiTable`.

### C. Muhafidz & Absensi Asatidz (`src/features/muhafiz`)
- `normalizeMuhafiz` tetap mempertahankan field `halaqah` untuk kompatibilitas mundur, sekaligus menambahkan `halaqah_assignments` berisi peran per halaqah (`UTAMA | PENDAMPING | PENGGANTI`) dan `sesi_ids`.
- Menambahkan **`MuhafizDetailDrawer`** (`Sheet`) untuk detail akun, status, penugasan halaqah, dan aksi cepat.
- Menyeragamkan validasi telepon, memperbaiki `onOpenChange`, menghapus state `success` tak terpakai di `EditAkun`, mengganti FontAwesome ke `lucide-react`, memakai `<Term code="MUHAFIZ" />`, serta memperbaiki empty state saat filter aktif di `DaftarAkun`.
- Meredesign `InputAbsensiAsatidz`:
  - **Desktop:** tombol segmen 1-klik `H | I | S | T | A`, tombol `Tandai Semua Hadir`, banner info muhafiz yang tidak terjadwal di sesi terpilih, dan sticky bar simpan (nonaktif saat `draftCount === 0`).
  - **Mobile (sederhana):** satu filter bar ringkas (`Sesi` + `Tanggal` + `Semua Hadir`), daftar flat bergaris pemisah hairline, track segmen 5-tombol terpadu `H | I | S | T | A`, titik amber kecil untuk draft belum disimpan, legenda 1 baris, dan satu tombol simpan penuh.
- Meningkatkan `RekapAbsensiAsatidz` (mempertahankan ekspor `getRecentMonthOptions` dan `buildRekapStatusMap`): strip ringkasan horizontal, pencarian muhafiz, filter sesi, kolom `% Hadir`, dan pembeda hari libur sesi (`—`) vs hari aktif belum terisi (`·`).
