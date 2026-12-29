# Desain Ulang Arsitektur Navigasi & UX (`HalaqahId`)

| Metadata | Detail |
|---|---|
| **Tanggal** | 2026-12-30 |
| **Ruang Lingkup** | Sidebar, In-Page Sub-Navigation, Command Palette (`⌘K`), Top Header Account Menu, Breadcrumb, dan Mobile Dock untuk seluruh peran (`SUPERADMIN`, `ADMIN`, `KOORDINATOR_TAHFIZ`, `MUHAFIZ`) |
| **Prinsip Desain** | *"The Quiet Classroom"* (`DESIGN.md`): permukaan datar, aksen Tahfidz Green ≤ 10%, netral *cool-whisper*, satu keluarga font sistem, label *sentence-case* tanpa *uppercase tracked eyebrows* atau penomoran seksi |
| **Status** | Disetujui untuk implementasi langsung |

---

## 1. Diagnosa Kondisi Sebelumnya

1. **Sidebar terlalu padat dan berulang:**
   - **Kepala Muhafidz** memuat **31 item** di sidebar; **13 di antaranya** (Rubrik, Kategori, Form Setoran, Target, Ujian, Profil Sekolah, Branding, Terminologi, Role & Permission, Langganan, SOP, Audit Logs, Tempat Sampah) sudah tersedia di Hub Pengaturan (`/kepala-muhafidz/settings`).
   - **Muhafiz** memuat **14 item** rata dalam satu daftar panjang tanpa pengelompokan tugas.
   - **Superadmin** memuat **11 item**, dengan **5 item** duplikat terhadap Hub Pengaturan.
2. **Fitur serumpun terpencar sebagai menu tingkat atas:**
   - Absensi & Perizinan; Input Setoran & Tahfidz AI; Laporan, Peta Hafalan & Leaderboard; Rapor, Ijazah & Silsilah Sanad; Kelola Halaqah & Sesi; Program, Kalender Akademik & Hari Libur.
3. **4 halaman yatim belum punya pintu masuk navigasi:**
   - `murajaah` (SRS & Mutasyabihat), `events` (Event Tahfidz), `dokumen` (Dokumen Lembaga), dan `approvals` (Pusat Persetujuan).
4. **Top Header & Mobile kurang jelas:**
   - Avatar di pojok kanan atas langsung melempar ke `/settings`, tanpa akses cepat ke Profil Saya, Profil Sekolah, SOP, atau Keluar.
   - Drawer `Menu` di mobile mengulang puluhan item sidebar sekaligus tanpa hierarki.

---

## 2. Arsitektur Informasi 3 Lapis

| Lapis | Peran | Aturan Desain |
|---|---|---|
| **1. Sidebar (Workspace Utama)** | Tujuan kerja harian & modul inti | Maks. 9 item Kepala, 7 item Muhafiz, 6 item Platform Superadmin (4 item Tenant Superadmin). Semua grup langsung terbuka (*no accordion chevron clutter*), label *sentence-case*, nol duplikasi dengan Pengaturan. |
| **2. In-Page Sub-Navigation (`PageSubNav`)** | Perpindahan cepat antar halaman serumpun dalam satu workspace | Tab horizontal *underline* di bawah breadcrumb. Hanya muncul jika workspace aktif memiliki >1 sub-halaman yang cocok langsung. Semua URL existing tetap dipertahankan (*zero breaking change*). |
| **3. Settings Hub (`/settings`) + Quick Jump (`⌘K`)** | Satu pintu tunggal konfigurasi & lompat cepat ke halaman mana pun | Seluruh pengaturan kurikulum, lembaga, akses RBAC, integrasi, langganan, privasi, SOP, dan tempat sampah tinggal di `/settings` (dengan pintasan di `CommandNavigation` `⌘K` dan `UserAccountMenu`). |

---

## 3. Peta Navigasi per Peran

### 3.1 Kepala Muhafidz (`ADMIN` & `KOORDINATOR_TAHFIZ`) — 9 Item Sidebar, 3 Grup
- **Harian**
  - Dashboard (`/kepala-muhafidz`)
  - Kehadiran (`/kepala-muhafidz/absensi`) → Sub-nav: *Absensi Santri*, *Perizinan Santri*
  - Setoran & Hafalan (`/kepala-muhafidz/setoran`, termasuk `/setoran/mushaf`) → Sub-nav: *Input Setoran*, *Tahfidz AI*, *Murajaah*
- **Pemantauan & Evaluasi**
  - Laporan & Progres (`/kepala-muhafidz/laporan`) → Sub-nav: *Laporan Setoran*, *Peta Hafalan*, *Leaderboard*
  - Rapor & Sertifikasi (`/kepala-muhafidz/rapor`) → Sub-nav: *Rapor Santri*, *Ijazah Tahfidz*, *Silsilah Sanad*
- **Lembaga**
  - Kelola Muhafiz (`/kepala-muhafidz/muhafiz`, permission `user.manage`)
  - Halaqah & Sesi (`/kepala-muhafidz/halaqah`) → Sub-nav: *Kelola Halaqah*, *Sesi Halaqah* (mendukung *drill-down* `/halaqah/:id/*` tanpa menampilkan tab saudara yang tidak relevan)
  - Akademik & Program (`/kepala-muhafidz/program`) → Sub-nav: *Program Tahfidz*, *Kalender Akademik*, *Hari Libur*
  - Komunikasi & Arsip (`/kepala-muhafidz/pengumuman`) → Sub-nav: *Pengumuman*, *Event Tahfidz*, *Dokumen Lembaga*, *Persetujuan*
- **Dipusatkan di Pengaturan (`/kepala-muhafidz/settings`):** Profil Saya, Profil Sekolah, Branding & Tema (Admin), Terminologi (Admin), Role & Permission (Admin), Portal Developer (Admin), Kategori/Form/Rubrik/Target/Ujian, Langganan & Kuota, Privasi & UU PDP, Audit Logs, Informasi & SOP, Tempat Sampah.

### 3.2 Muhafiz (`MUHAFIZ`) — 7 Item Sidebar, 2 Grup
- **Harian**
  - Dashboard (`/muhafidz`)
  - Kehadiran (`/muhafidz/absensi`) → Sub-nav: *Absensi Hari Ini*, *Perizinan Santri*
  - Setoran & Hafalan (`/muhafidz/setoran`, termasuk `/setoran/mushaf`) → Sub-nav: *Input Setoran*, *Tahfidz AI*, *Murajaah*
  - Kelola Santri (`/muhafidz/santri`)
- **Progres & Kegiatan**
  - Progres & Peringkat (`/muhafidz/progres`) → Sub-nav: *Progres Santri*, *Peta Hafalan*, *Leaderboard*
  - Rapor & Sertifikasi (`/muhafidz/rapor`) → Sub-nav: *Rapor Santri*, *Ijazah Tahfidz*, *Silsilah Sanad*
  - Info & Kegiatan (`/muhafidz/pengumuman`) → Sub-nav: *Pengumuman*, *Event Tahfidz*, *Dokumen Lembaga*, *Persetujuan*
- **Dipusatkan di Pengaturan (`/muhafidz/settings`):** Profil Saya, Informasi & SOP, Privasi & UU PDP.

### 3.3 Superadmin (`SUPERADMIN`) — 6 Item Platform / 4 Item Tenant, 2 Grup
- **Platform** (label menjadi **Organisasi** untuk Tenant Superadmin)
  - Dashboard (`/superadmin`)
  - Kelola Tenant (`/superadmin/tenants`, *platform only*)
  - Kelola Sekolah (`/superadmin/sekolah`)
  - Pengguna & Akses (`/superadmin/users`, permission `user.manage`) → Sub-nav: *Kelola Pengguna*, *Role & Permission* (`/superadmin/roles`)
- **Konten & Audit**
  - Kelola Blog (`/superadmin/blog`, feature `BLOG`, *platform only*)
  - Audit Logs (`/superadmin/audit-logs`)
- **Dipusatkan di Pengaturan (`/superadmin/settings`):** Pengaturan Platform (*platform only*), Profil Saya, Branding & Tema, Terminologi, Portal Developer, Informasi & SOP, Tempat Sampah.

---

## 4. Peningkatan Shell & UX Navigasi

1. **`AppSidebar`:** Ramping tanpa *collapsible chevron*, ikon konsisten `lucide-react`, footer berisi profil ringkas klik-ke-profil dengan avatar asli, tombol **Pengaturan** dengan deteksi aktif bebas *double-highlight* (termasuk mengecualikan `/superadmin/roles` karena sudah aktif di workspace *Pengguna & Akses*), serta tombol **Keluar**.
2. **`PageSubNav`:** Tab horizontal *underline* yang responsif di bawah breadcrumb untuk navigasi dalam workspace tanpa menambah kepadatan sidebar.
3. **`CommandNavigation` (`⌘K` / `Ctrl+K`):** Palet pencarian halaman cepat di Top Header yang menghormati `FeatureGate`, `PermissionGate`, dan terminologi kustom sekolah.
4. **`UserAccountMenu`:** Dropdown avatar di Top Header berisi identitas pengguna, peran, tombol keluar impersonasi (jika aktif), tautan *Profil Saya*, *Profil Sekolah* (Kepala), *Pengaturan*, *Informasi & SOP*, dan *Keluar*.
5. **`AppBreadcrumb`:** Sadar hierarki workspace (mis. `Beranda > Kehadiran > Perizinan Santri`) dan otomatis menyisipkan `Pengaturan` untuk rute pengaturan yang tidak diawali `/settings/` (mis. `/profil`, `/profil-sekolah`, `/subscription`, `/audit-logs`, `/developer`, `/privacy`).
6. **`MobileDock`:** Tetap 4 pintasan utama + tombol **Menu** (`Menu Lainnya`). Drawer menampilkan grup *sentence-case* dengan *pill* sub-halaman yang rapi, serta menjaga seluruh selector E2E existing.

---

## 5. Non-Goals & Kompatibilitas

- Tidak mengubah atau menghapus satu pun definisi route di `src/routes/*.tsx`.
- Tidak mengubah implementasi internal halaman-halaman fitur.
- Seluruh URL deep-link, bookmark, dan tautan internal tetap berfungsi penuh.
