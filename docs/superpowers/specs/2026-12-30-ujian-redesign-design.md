# Rancangan Sistem & UI/UX: Fitur Ujian Tahfidz (Ruang Kerja Ujian Terpadu)

| Metadata | Detail |
|---|---|
| **Tanggal** | 30 Desember 2026 |
| **Status** | Draft — Menunggu persetujuan pengguna |
| **Cakupan** | Frontend (`HalaqahId`) & Backend (`halaqahid-be`) — Modul Ujian, Rubrik Ujian, Progres Santri, Rapor, Ijazah, Portal Wali, Notifikasi In-App, Tempat Sampah, dan Dokumentasi API |
| **Route Terkait** | `/kepala-muhafidz/ujian` (baru), `/muhafidz/ujian` (baru), `/kepala-muhafidz/settings/ujian` (dipertahankan), `/kepala-muhafidz/setoran` & `/muhafidz/setoran` (tab Ujian Tahfiz dipertahankan & berbagi komponen inti) |
| **Acuan Visual & Navigasi** | `HalaqahId/DESIGN.md` (*"The Quiet Classroom"*), `HalaqahId/docs/superpowers/specs/2026-12-30-navigation-redesign-design.md`, `HalaqahId/docs/superpowers/specs/2026-12-29-input-setoran-redesign-design.md` |
| **Desain FigCraft** | `/home/muharits/Documents/ArtCraft/Agents/FigCraft/ujian-tahfidz-redesign.figcraft` (folder resmi agent FigCraft) |

---

## 1. Ringkasan Eksekutif & Temuan Audit

Sistem ujian di Halaqah.id saat ini sudah memiliki fondasi backend dan database yang baik (`UjianTemplate`, `UjianJadwal`, `UjianSnapshotMateri`, `UjianHasil`, `UjianHasilDetail`, `UjianHasilNilaiRubrik`), dukungan dua metode penilaian (`FORMULA` & `RUBRIK`), dua mode soal (`SINGLE_PASS` & `MULTI_SOAL`), penguncian snapshot materi, serta integrasi awal ke Rapor, Ijazah, dan Portal Wali.

Namun, hasil audit menyeluruh terhadap `HalaqahId`, `halaqahid-be`, dan dokumentasi mengidentifikasi **17 temuan masalah** yang perlu diselesaikan secara tuntas:

### A. Fitur Backend yang "Buntu" di Frontend (Gap Utama)
1. **Penilaian Rubrik tidak dapat dibuat dari UI:** Backend (`ujian.service.ts`) dan `DynamicExamForm.tsx` mendukung `metode_penilaian: "RUBRIK"`, tetapi `ExamTemplateForm.tsx` dan `useUjianSettings.ts` tidak menyediakan pilihan metode `FORMULA` vs `RUBRIK` maupun dropdown `id_rubrik`. Akibatnya, fitur ujian berbasis rubrik (termasuk grafik perbandingan rubrik di laporan) tidak bisa digunakan lewat UI.
2. **KKM terkunci `70` & predikat statis:** `useUjianSettings.ts` men-hardcode `aturan_kelulusan: { kkm: 70 }` tanpa field input di form, dan batas predikat (90/80/70/60) di-hardcode di `ujian.service.ts`.
3. **Templat tidak dapat di-edit / dinonaktifkan di UI:** Endpoint `PUT /api/ujian/templates/:id_template` dan method `ujianService.updateExamTemplate` tersedia, tetapi `ExamTemplateTable.tsx` hanya menampilkan tombol Hapus.
4. **Alur Remedial & Susulan tidak tersedia di UI:** Backend mendukung `tipe_percobaan` (`UTAMA | REMEDIAL | SUSULAN`) dan `id_parent_hasil`, namun `DynamicExamForm.tsx` men-hardcode `tipe_percobaan: "UTAMA"`.
5. **Tidak ada pencegahan submit ganda (`UTAMA`) maupun revisi hasil:** `submitExam` di `ujian.service.ts` mengizinkan santri disubmit berkali-kali sebagai `UTAMA` pada jadwal yang sama (menggelembungkan metrik `total_peserta` laporan), dan belum ada endpoint koreksi/revisi hasil ujian.
6. **Komponen riwayat ujian santri yatim (*orphaned*):** `ExamHistoryTable.tsx` sudah dibangun, tetapi tidak di-render di `progres-santri-page.tsx` maupun halaman detail santri mana pun.

### B. Bug Logika & Ketidakcocokan Kontrak Frontend–Backend
7. **Ketidakcocokan evaluator & konteks formula FE–BE:**
   - Di `DynamicExamForm.tsx`, mode `SINGLE_PASS` menyuntikkan `total_k/avg_k/max_k/min_k` dan mode `MULTI_SOAL` menyuntikkan variabel polos `k = total`, serta mengonversi string kosong (`""`) menjadi `0`. Di `ujian.service.ts`, `SINGLE_PASS` hanya mengenal `k` dan `MULTI_SOAL` hanya mengenal `total_k/avg_k/max_k/min_k`.
   - Penanganan minus unary di `evaluateFormula.ts` mengubah `-x` menjadi `0 - x` (precedence salah pada kasus `2 * -(3 + 1)` → `-4`), berbeda dengan backend `expression-evaluator.ts` yang memakai operator `u-` ber-precedence 3 (→ `-8`).
8. **Bug edit jadwal yang snapshot-nya terkunci / sudah memiliki hasil:** Backend membandingkan `Date.getTime()`, sementara `useUjianSettings.ts` memotong tanggal menjadi `yyyy-MM-dd` lalu mengembalikannya via `new Date(...).toISOString()`. Mengubah status ke `SELESAI` atau mengubah catatan saja gagal 400 bila jam tersimpan di DB bukan `00:00:00.000Z`. Di `JadwalDialogs.tsx`, field terkunci dan opsi transisi status ilegal (`SELESAI -> DRAFT/AKTIF`) tidak dinonaktifkan.
9. **Celah imutabilitas & kalkulasi `UjianSnapshotMateri`:**
   - `lockSnapshot` melewati santri dengan `sList.length === 0`, sehingga setoran *backdated* setelah lock tetap dihitung dinamis oleh `getAutoRangeFromSetoran`.
   - Saat membaca snapshot, `target_belum_tercapai` selalu di-hardcode `0`.
   - Rentang awal/akhir diambil dari setoran pertama & terakhir secara kronologis, bukan cakupan posisi minimum & maksimum ayat Al-Quran.
10. **Bug pada `DynamicExamForm.tsx` & `ExamTemplateForm.tsx`:**
    - Mode `MULTI_SOAL` memaksa `end_surat_id = start_surat_id` (tidak bisa lintas surah) dan tidak memvalidasi `QuranSurah.jumlah_ayat` (fallback `endAyat || 10` padahal Al-Fatihah hanya 7 ayat).
    - Pada metode `RUBRIK`, `DynamicExamForm.tsx` tetap mengirim array `questions` berisi data *dummy* Al-Fatihah 1–7 dan menampilkan teks `Rumus: ` kosong di footer.
    - Deskripsi kartu *Mode Ujian* di `ExamTemplateForm.tsx` terbalik terhadap preset `applyPresetPekanan` & `applyPresetBulanan` di `useUjianSettings.ts`.
    - Kotak "Variabel Kesalahan" di simulator `ExamTemplateForm.tsx` men-hardcode `total_salah_jali || jumlah_kesalahan`, sehingga selalu `0` untuk nama variabel kustom lain.
11. **Bug adapter & tampilan `ExamHistoryTable.tsx`:**
    - `getExamHistoryForSantri` tidak men-select `formula_expression`, padahal dibaca di `ujian-api.ts`.
    - Adapter membaca `nr.id_nilai_rubrik`, padahal nama kolom DB adalah `nr.id_nilai`.
    - `SINGLE_PASS` hanya menyimpan `start_juz/end_juz/total_halaman` di `soal_detail`, menyebabkan tampilan `"Juz X undefined -> Juz Y undefined"`.
    - Fragment `<>` di dalam `.map()` tidak memiliki prop `key`.

### C. Otorisasi, Validasi & Pengalaman Pengguna (UX)
12. **Inkonsistensi otorisasi:** `getExamHistoryForSantri` hanya memeriksa `user.permissions` tanpa fallback `UJIAN_ADMIN_ROLES` (berbeda dari `ensureCanAccessUjianSantri`).
13. **Validasi input kurang ketat:** `updateJadwal` & `updateTemplate` belum memakai `validatePositiveInt4` untuk ID relasi; `submitExam` belum memvalidasi rentang `start_surat_id`/`end_surat_id` (1–114), batas `jumlah_ayat`, maupun jumlah soal `MULTI_SOAL`.
14. **Aksesibilitas navigasi & peran Muhafiz:** Manajemen & laporan ujian tersembunyi di dalam Hub Pengaturan; Muhafiz belum dapat melihat daftar jadwal & rekap hasil ujian halaqah binaannya sendiri (`GET /api/ujian/laporan` hanya mengizinkan `UJIAN_VIEW_ALL`/`UJIAN_MANAGE`, tanpa pagination).

### D. Celah Integrasi Lintas Modul & Drift Dokumentasi
15. **Rapor (`rapor.service.ts`, `rapor.repository.ts`, `RaporPage.tsx`, `RaporPdfTemplate.tsx`):**
    - `total_ujian_diikuti` menggunakan `ujianHasilList.length` (termasuk percobaan remedial), sedangkan `total_ujian_lulus` menggunakan daftar terdeduplikasi per jadwal.
    - Query `findUjianHasilForRapor` dan `findUjianHasilForRaporBatch` tidak mengecualikan jadwal berstatus `DIBATALKAN` (maupun `DRAFT`).
    - Modal detail `RaporPage.tsx` dan `RaporPdfTemplate.tsx` belum menampilkan tabel rincian ujian dari `data_snapshot.hasil_ujian.list`.
16. **Portal Wali (`portal.repository.ts`, `PortalUjianView.tsx`):** Belum menampilkan badge percobaan (`Utama / Remedial / Susulan`), cakupan materi yang diujikan, dan rincian soal/rubrik (meski `detail_jawaban` sudah di-query), serta belum menyaring jadwal `DIBATALKAN`.
17. **Drift Dokumentasi:** `halaqahid-be/ARCHITECTURE.md` dan `src/modules/ujian/docs/ujian.schemas.ts` memuat nama field & enum lama (`nama_ujian`, `SEKALI_DUDUK | BERTAHAP`, `TERJADWAL | BERLANGSUNG`, top-level `kkm`).

---

## 2. Intent, Goals, Non-Goals & Anti-Goals

### Intent & Alasan
Mengubah fitur ujian dari sekadar form pencatatan nilai terpisah menjadi **Ruang Kerja Ujian Terpadu (*Unified Exam Workspace*)** yang sejajar dengan standar kualitas *Input Setoran*, bebas dari inkonsistensi kontrak frontend–backend, serta terhubung utuh ke seluruh ekosistem evaluasi santri (Rubrik, Setoran/Snapshot, Progres, Rapor, Ijazah, Portal Wali, Notifikasi, dan Tempat Sampah).

### Goals
- **Ruang Uji *Split-Workspace* berorientasi antrean peserta:** Muhafiz/Penguji memilih jadwal aktif → melihat daftar santri target beserta status (*Belum Diuji / Lulus / Perlu Remedial / Susulan*) → menilai cepat dengan tombol *"Simpan & Santri Berikutnya"*.
- **Panel Bantu Mushaf 15 Baris opsional** di dalam Ruang Uji untuk memilih rentang soal lintas surah pada mode `MULTI_SOAL`.
- **Konfigurasi Templat Ujian lengkap:** mendukung metode `FORMULA` dan `RUBRIK` (terhubung ke `RubrikTemplate` bertipe `UJIAN`), KKM & aturan predikat kustom, Edit, Duplikat, serta Toggle Aktif/Nonaktif.
- **Perbaikan penuh integritas data & kontrak FE–BE:** paritas evaluator formula (`u-` precedence 3 & konteks variabel identik), validasi kalender WIB pada jadwal terkunci, imutabilitas snapshot 100% termasuk santri 0 setoran, rentang surah/ayat berbasis posisi minimum–maksimum Al-Quran, dan partial unique index pencegah duplikasi hasil `UTAMA`.
- **Alur Remedial, Susulan & Revisi Beraudit:** 1-klik Remedial terikat ke `id_parent_hasil`, dukungan input `SUSULAN`, serta revisi hasil ujian (`PUT /api/ujian/hasil/:id_hasil`) dengan alasan wajib, audit log sebelum/sesudah, dan proteksi otomatis bila hasil sudah dipakai `IjazahHafalan` aktif.
- **Integrasi lintas modul utuh:** `ExamHistoryTable` terpasang di Progres Santri, rincian ujian tampil di Modal & PDF Rapor (dengan deduplikasi akurat), Portal Wali menampilkan badge percobaan & cakupan materi, pre-fill `total_juz` cerdas pada Ijazah, notifikasi in-app non-blocking (`notifikasi.service.ts`), dan *Trash/Restore* untuk templat/jadwal terhapus.
- **Sinkronisasi dokumentasi:** `ARCHITECTURE.md`, `ujian.schemas.ts`, `ujian.docs.ts`, dan `DAFTAR_FITUR.md` selaras dengan skema & perilaku aktual.

### Non-Goals
- **Penguji silang & dewan multi-penguji** (santri halaqah A dinilai lintas halaqah atau oleh beberapa penguji sekaligus dengan agregasi rata-rata) — dialokasikan ke fase lanjutan (Pendekatan 3).
- **Generator soal sambung-ayat otomatis** dari korpus `QuranAyat` — dialokasikan ke fase lanjutan (Pendekatan 3).
- **Kenaikan level akademik otomatis** setelah lulus ujian tanpa persetujuan manual Koordinator/Admin.
- **Antrean mutasi offline (*offline mutation queue*) untuk submit ujian** — modul ujian tetap *online-first* demi konsistensi kunci snapshot dan pencegahan konflik nilai `UTAMA`.
- **Menghapus atau memutus route/tab eksisting** (`/kepala-muhafidz/settings/ujian`, tab *Ujian Tahfiz* di `InputSetoranPage`, dan legacy API `/api/ujian/sessions/*`).

### Anti-Goals
- Memelihara dua implementasi evaluator rumus atau dua form penilaian ujian dengan perilaku berbeda antara FE dan BE.
- Mengizinkan pengubahan atau pembatalan `UjianHasil` yang sudah digunakan menerbitkan `IjazahHafalan` aktif (berisiko merusak keabsahan sertifikat/hash verifikasi).
- Melanggar estetika *"The Quiet Classroom"* (`HalaqahId/DESIGN.md`): Tahfidz Green >10% layar, *border-left/right* berwarna >1px, *gradient text*, bayangan tebal di atas `shadow-sm`, atau *uppercase tracked eyebrows* di setiap seksi.
- Menambah item top-level baru di sidebar utama di luar arsitektur Navigasi 3-Lapis.

---

## 3. Pendekatan yang Dipertimbangkan & Keputusan

| Pendekatan | Deskripsi | Trade-off | Keputusan |
|---|---|---|---|
| **Pendekatan 1: Stabilisasi & Penuntasan Sistem Eksisting (*Surgical Fix*)** | Menutup 17 temuan audit pada struktur halaman & skema DB yang ada tanpa migrasi dan tanpa perubahan navigasi. | Risiko regresi paling kecil dan pengerjaan tercepat. Namun UX menguji tetap berupa dropdown satu-per-satu tanpa antrean peserta/Mushaf, dan Muhafiz tidak punya ruang pantau rekap ujian halaqahnya. | Ditolak |
| **Pendekatan 2: Ruang Kerja Ujian Terpadu (*Unified Exam Workspace*) + Perbaikan End-to-End** | Seluruh perbaikan Pendekatan 1 ditambah pemisahan *Pengaturan Templat* vs *Pusat Ujian* (di bawah sub-nav *Setoran & Hafalan*), Ruang Uji *Split-Workspace* dengan antrean peserta & Mushaf, remedial/revisi 1-klik, notifikasi in-app, Trash/Restore, dan migrasi DB ringan non-destruktif. | Cakupan menengah (menambah endpoint antrean peserta, revisi, dan UI ruang uji baru), tetapi langsung menjawab kebutuhan kelas nyata dan mudah diperluas ke Pendekatan 3 tanpa bongkar ulang. | **Dipilih** |
| **Pendekatan 3: Ekosistem Munaqasyah Penuh (*Multi-Examiner & Academic Automation*)** | Seluruh Pendekatan 2 ditambah dewan multi-penguji/penguji silang, generator soal acak sambung-ayat, dan otomatisasi kenaikan level akademik. | Paling lengkap untuk munaqasyah formal berskala besar, namun menuntut perombakan skema & RBAC yang luas serta waktu pengerjaan jauh lebih panjang. | Ditolak (disimpan sebagai evolusi fase berikutnya) |

**Alasan pemilihan:** Pendekatan 2 dipilih pengguna karena menuntaskan seluruh celah/bug audit sekaligus menghadirkan alur operasional ujian yang profesional dan konsisten dengan *Input Setoran* serta *Navigasi 3-Lapis* dengan perubahan skema database yang tetap ramping dan aman.

---

## 4. Arsitektur Informasi, Navigasi & Matriks RBAC

### 4.1 Penempatan Navigasi (Selaras Navigasi 3-Lapis)
Tidak ada item sidebar tingkat atas baru yang ditambahkan. Perubahan mengikuti pola `PageSubNav` dan `Settings Hub` di `2026-12-30-navigation-redesign-design.md`:

- **Operasional — Sub-nav di bawah workspace `Setoran & Hafalan`:**
  - Kepala / Admin / Koordinator: `Input Setoran | Tahfidz AI | Murajaah | Ujian Tahfidz` (`/kepala-muhafidz/ujian`, dilindungi `FeatureRouteGuard code="UJIAN"`).
  - Muhafiz: `Input Setoran | Tahfidz AI | Murajaah | Ujian Tahfidz` (`/muhafidz/ujian`, dilindungi `MuhafizGuard` + `FeatureRouteGuard code="UJIAN"`).
  - Di dalam halaman **Pusat Ujian Terpadu** (`/ujian`), terdapat 3 tab *in-page*:
    1. **Ruang Uji** (default) — *Split-Workspace* antrean peserta, kartu snapshot, form penilaian, dan panel Mushaf opsional.
    2. **Jadwal & Peserta** — kalender/daftar jadwal ujian, detail & kunci snapshot, target halaqah, dan progres peserta per jadwal.
    3. **Laporan & Analisis** — KPI, filter lengkap, analisis perbandingan kriteria rubrik, tabel hasil dengan aksi Detail / Remedial / Revisi, serta ekspor PDF/CSV.
- **Konfigurasi — Hub Pengaturan:**
  - `/kepala-muhafidz/settings/ujian` tetap menjadi satu pintu pengelolaan **Templat Ujian** (khusus `ADMIN`, `KOORDINATOR_TAHFIZ`, `SUPERADMIN`).
  - Header `/settings/ujian` menyediakan tautan cepat `Buka Pusat Ujian →` dan tautan silang ke `/kepala-muhafidz/settings/rubrik` saat memilih metode `RUBRIK`.
- **Kompatibilitas Tab *Ujian Tahfiz* di `InputSetoranPage`:**
  - Tab tersebut tetap ada (atau mengarahkan ke komponen inti `ExamWorkspaceCore` yang sama) sehingga *zero breaking change* untuk pengguna maupun tautan lama.

### 4.2 Matriks Otorisasi & RBAC
Seluruh fungsi layanan ujian menyeragamkan pengecekan akses lewat helper tunggal `ensureCanAccessUjianSantri` (memeriksa `user.permissions` **dan** fallback `UJIAN_ADMIN_ROLES = ["ADMIN", "SUPERADMIN", "KOORDINATOR_TAHFIZ"]` — catatan: `enum Role` di `User.prisma` hanya memuat `SUPERADMIN | ADMIN | KOORDINATOR_TAHFIZ | MUHAFIZ`, sehingga referensi legacy `TENANT_ADMIN` dibersihkan dari helper ini). Hal ini sekaligus memperbaiki `getExamHistoryForSantri`.

| Endpoint / Aksi | `ujian:manage` | `ujian:view-all` | `ujian:create` | `ujian:view-own` | Catatan Scoping |
|---|:---:|:---:|:---:|:---:|---|
| `GET /templates` | Ya | Ya | Ya* | — | *Diizinkan hanya untuk membaca metadata templat terkait jadwal aktif yang dilihat penguji (atau disematkan di `GET /jadwal`). |
| `POST / PUT / DELETE / PATCH toggle / restore /templates` | Ya | — | — | — | Khusus pengelola sekolah. |
| `GET /jadwal` | Ya | Ya | — | Ya | User tanpa `view-all`/`manage` hanya melihat jadwal yang `target_halaqah_ids` = `null` atau memuat minimal satu halaqah binaannya. |
| `POST / PUT / DELETE / restore /jadwal` & `lock-snapshot` | Ya | — | — | — | Khusus pengelola sekolah. |
| `GET /jadwal/:id/peserta` | Ya | Ya | — | Ya | User `view-own` otomatis terfilter hanya santri halaqah binaannya. |
| `GET /jadwal/:id/kalkulasi/:id_santri` | Ya | Ya | — | Ya | Validasi `ensureCanAccessUjianSantri`. |
| `POST /hasil` | Ya | — | Ya | — | Validasi `ensureCanAccessUjianSantri` + jadwal `AKTIF`. |
| `PUT /hasil/:id_hasil` (Revisi) | Ya | — | Ya* | — | *Hanya untuk hasil yang ia uji sendiri **dan** belum dipakai Ijazah/memiliki anak remedial; `ujian:manage` dapat merevisi seluruh hasil sekolah yang belum terkunci Ijazah. |
| `GET /hasil/santri/:id_santri` | Ya | Ya | — | Ya | Diperbaiki agar memakai `ensureCanAccessUjianSantri`. |
| `GET /laporan` | Ya | Ya | — | Ya | **Baru:** `view-own` diizinkan dan otomatis ter-scope hanya halaqah binaan user (menolak `id_halaqah` di luar binaan dengan `403`). |

*Catatan Keputusan Builder:* Tidak ada kode permission baru yang ditambahkan pada fase ini agar matriks RBAC di tabel `RolePermission` & UI `KelolaRolePage` tetap kompatibel tanpa migrasi data izin.

---

## 5. Desain Skema Database & Migrasi Non-Destruktif

Seluruh perubahan bersifat *additive* (non-destruktif) pada `halaqahid-be/prisma/schema/UjianKustom.prisma` beserta skrip rollback SQL di `prisma/rollback/`.

### 5.1 Perubahan Model

```prisma
model UjianJadwal {
  // ...kolom eksisting...
  target_halaqah_ids Json? // null = seluruh halaqah aktif sekolah; number[] = jadwal khusus halaqah tertentu
}

model UjianSnapshotMateri {
  // ...kolom eksisting...
  target_expected       Float?
  target_tercapai       Float?
  target_belum_tercapai Float?
  target_satuan         String? // HALAMAN | AYAT | BARIS | JUZ
}

model UjianHasil {
  // ...kolom eksisting...
  updated_by      Int?
  alasan_revisi   String?
  revisi_ke       Int     @default(0)
  revisor         User?   @relation("UjianHasilRevisor", fields: [updated_by], references: [id_user], onDelete: SetNull)

  @@index([updated_by])
}
```

### 5.2 Constraint Integritas & Indeks PostgreSQL
- **Partial Unique Index** (lewat SQL migrasi, karena Prisma belum mendukung `WHERE` pada `@@unique` di semua versi):
  Menjamin setiap pasangan `(id_jadwal, id_santri)` hanya boleh memiliki **paling banyak satu percobaan awal** (`UTAMA` **atau** `SUSULAN` — tidak boleh ganda dan tidak boleh ada `UTAMA` dan `SUSULAN` bersamaan pada satu jadwal):
  ```sql
  CREATE UNIQUE INDEX IF NOT EXISTS uq_ujian_hasil_awal_per_jadwal_santri
  ON ujian_hasil (id_jadwal, id_santri)
  WHERE tipe_percobaan IN ('UTAMA', 'SUSULAN');
  ```
- **Standar JSON `UjianTemplate.aturan_kelulusan`:**
  ```ts
  interface AturanKelulusan {
    kkm: number; // 0..100, default 70
    predikat_rules?: Array<{
      min: number;   // batas bawah inklusif 0..100, diurutkan desc
      label: string; // contoh: "Mumtaz", "Jayyid Jiddan", ...
    }>;
  }
  ```
  Jika `predikat_rules` tidak disetel, backend & frontend memakai fallback default yang sama:
  `90 → "Mumtaz"`, `80 → "Jayyid Jiddan"`, `70 → "Jayyid"`, `60 → "Maqbul"`, `< 60 → "Rasib (Mengulang)"`.
  *(Catatan: validasi memastikan setiap `min` unik, berada di `0..100`, `label` non-kosong maks 50 karakter, dan terdapat rule `min: 0` atau fallback otomatis `"Rasib (Mengulang)"`.)*

### 5.3 Strategi Migrasi Forward-Compatible & Rollback (2-Langkah)
1. **Expand (Migrasi Kolom):** jalankan `ALTER TABLE` untuk seluruh kolom nullable/ber-default (`target_halaqah_ids`, kolom target pada `ujian_snapshot_materi`, serta `updated_by`/`alasan_revisi`/`revisi_ke` pada `ujian_hasil`).
2. **Preflight Audit Duplikat:** jalankan query deteksi duplikat `UTAMA`/`SUSULAN` pada `(id_jadwal, id_santri)`. Bila ada data lama duplikat di staging/produksi, jangan hapus otomatis — jalankan skrip rekonsiliasi manual yang mempertahankan satu baris utama (prioritas: baris yang direferensikan `IjazahHafalan`, lalu yang memiliki `remedial_hasil`, lalu terbaru) dan mengubah baris duplikat lainnya menjadi `REMEDIAL` dengan `id_parent_hasil` mengarah ke baris utama.
3. **Constrain (Indeks Unik):** setelah audit bersih, jalankan `CREATE UNIQUE INDEX uq_ujian_hasil_awal_per_jadwal_santri`.
4. **Rollback SQL:** `DROP INDEX IF EXISTS uq_ujian_hasil_awal_per_jadwal_santri;` dan `ALTER TABLE ... DROP COLUMN ...`.

---

## 6. Kontrak API Backend & Perbaikan Logika Inti

### 6.1 Templat Ujian
- `GET /api/ujian/templates` — daftar templat aktif (`deleted_at: null`), mendukung query opsional `?include_inactive=true` dan `?metode_penilaian=FORMULA|RUBRIK`.
- `POST /api/ujian/templates` & `PUT /api/ujian/templates/:id_template`:
  - Gunakan `validatePositiveInt4` untuk `id_rubrik` dan `id_template`.
  - Validasi `aturan_kelulusan.kkm` (0–100) dan `aturan_kelulusan.predikat_rules` (bila ada).
  - Bila `metode_penilaian === "RUBRIK"`: wajib `id_rubrik` bertipe `UJIAN` milik sekolah yang sama dengan total bobot kriteria = 100%. `formula_expression` disimpan `null`, `input_schema` disimpan `[]`.
  - Bila `metode_penilaian === "FORMULA"`: wajib `input_schema` dengan key unik (dan **bukan** kata kunci tercadang `__proto__`, `constructor`, `prototype`, serta tidak berbenturan prefix agregasi `total_/avg_/max_/min_` di mode `MULTI_SOAL`), wajib `formula_expression` lolos `validateExpressionSyntax`, dan **peringatan/penolakan variabel tak dikenal** yang tidak ada di `input_schema`.
  - Pada `PUT`, izinkan perubahan `nama_template`, `deskripsi`, `is_aktif` meskipun templat sudah dipakai jadwal aktif/selesai; tetap kunci perubahan `input_schema`, `formula_expression`, `id_rubrik`, `metode_penilaian`, `jenis_ujian`, `jumlah_soal`, `soal_acak_tanpa_detail`, `filter_jenis_kategori`, dan `aturan_kelulusan` jika sudah dipakai jadwal `AKTIF`/`SELESAI`.
- `PATCH /api/ujian/templates/:id_template/toggle` — mengubah `is_aktif` secara atomik + catat audit log.
- `GET /api/ujian/templates/trash` & `POST /api/ujian/templates/:id_template/restore` — melihat dan memulihkan templat yang ter-soft-delete.
- `DELETE /api/ujian/templates/:id_template` — soft-delete (ditolak bila masih digunakan jadwal aktif/belum terhapus).

### 6.2 Jadwal Ujian & Trash/Restore
- `GET /api/ujian/jadwal` — mendukung filter `start_date`, `end_date`, `status`, `id_template`, `id_halaqah`, serta menyertakan ringkasan `peserta_summary` opsional (`?include_summary=true`).
- `POST /api/ujian/jadwal` & `PUT /api/ujian/jadwal/:id_jadwal`:
  - Gunakan `validatePositiveInt4` untuk `id_template` dan setiap elemen `target_halaqah_ids` (pastikan semua halaqah milik sekolah yang sama & `deleted_at: null`). Bila `target_halaqah_ids` array kosong `[]`, normalisasi menjadi `null` (seluruh sekolah).
  - **Perbaikan bug edit jadwal terkunci:** perbandingan kesamaan `tanggal_ujian`, `periode_start`, dan `periode_end` wajib memakai **string tanggal kalender zona waktu sekolah** (`formatDateInTimeZone(date, schoolTz)` → `YYYY-MM-DD`), **bukan** `Date.getTime()`. Dengan demikian, mengubah `status` ke `SELESAI`, memperbarui `judul_jadwal`, atau mengedit `catatan` tidak akan pernah gagal 400 karena selisih jam UTC.
  - **Validasi transisi status eksplisit:**
    - `DRAFT` → `AKTIF`, `DIBATALKAN` (atau tetap `DRAFT`)
    - `AKTIF` → `SELESAI`, `DIBATALKAN` (atau tetap `AKTIF`)
    - `SELESAI` / `DIBATALKAN` → terminal (tidak dapat kembali ke `DRAFT` atau `AKTIF`)
  - Saat status berubah dari `DRAFT` → `AKTIF`, picu notifikasi in-app non-blocking kepada Muhafiz halaqah target (lihat Bagian 8.5).
- `GET /api/ujian/jadwal/trash` & `POST /api/ujian/jadwal/:id_jadwal/restore` — melihat & memulihkan jadwal terhapus (memastikan `template` induk masih aktif/belum terhapus).
- `DELETE /api/ujian/jadwal/:id_jadwal` — soft-delete (ditolak bila snapshot terkunci atau sudah punya hasil ujian).

### 6.3 Antrean Peserta per Jadwal (Endpoint Baru)
- `GET /api/ujian/jadwal/:id_jadwal/peserta`
  - **Query params:** `id_halaqah?`, `status?` (`ALL | BELUM_DIUJI | LULUS | PERLU_REMEDIAL | SUSULAN`), `search?` (nama/NIS), `page?`, `limit?`.
  - **Sumber santri target:** santri aktif sekolah (`deleted_at: null`, `status: "AKTIF"`) yang `id_halaqah`-nya termasuk `jadwal.target_halaqah_ids` (atau seluruh santri aktif sekolah bila `null`), ditambah santri yang **sudah** memiliki `UjianHasil` pada jadwal ini (agar riwayat ujian santri yang lulus/keluar sesudahnya tetap tampil). Semuanya dipersempit ke halaqah binaan bila pemanggil hanya memiliki `ujian:view-own`.
  - **Penentuan `status_peserta` per santri (urutan prioritas tegas):**
    1. Belum ada `UjianHasil` untuk jadwal ini → `BELUM_DIUJI`
    2. Sudah ada hasil, ambil hasil terakhir (`orderBy id_hasil desc`):
       - Jika `is_lulus === true` → `LULUS` (sertakan flag `is_susulan: boolean` & `sudah_ijazah: boolean`)
       - Jika `is_lulus === false` → `PERLU_REMEDIAL` (berlaku baik untuk `UTAMA`, `SUSULAN`, maupun `REMEDIAL` sebelumnya yang belum lulus; UI menampilkan badge tambahan `Susulan` bila percobaan awal adalah `SUSULAN`).
    - *Filter `status=SUSULAN`:* mengembalikan santri yang memiliki percobaan bertipe `SUSULAN` (baik sudah lulus maupun perlu remedial).
  - **Response:**
    ```json
    {
      "jadwal": { "id_jadwal": 1, "judul_jadwal": "...", "status": "AKTIF", "is_snapshot_locked": true },
      "summary": {
        "total_target": 20,
        "belum_diuji": 5,
        "lulus": 12,
        "perlu_remedial": 3,
        "susulan": 0,
        "sudah_dinilai": 15,
        "persentase_selesai": 75
      },
      "items": [
        {
          "id_santri": 10,
          "nama_santri": "Ahmad Fauzan",
          "nomor_induk_santri": "2026001",
          "id_halaqah": 2,
          "nama_halaqah": "Halaqah Umar bin Khattab",
          "status_peserta": "PERLU_REMEDIAL",
          "jumlah_percobaan": 1,
          "hasil_terakhir": {
            "id_hasil": 44,
            "nilai_akhir": 64.5,
            "predikat": "Maqbul",
            "is_lulus": false,
            "tipe_percobaan": "UTAMA",
            "revisi_ke": 0,
            "sudah_ijazah": false,
            "created_at": "..."
          },
          "snapshot": {
            "found": true,
            "start_surat_id": 78,
            "start_ayat": 1,
            "end_surat_id": 79,
            "end_ayat": 46,
            "total_halaman": 4,
            "jumlah_setoran": 12,
            "target_tercapai": 4,
            "target_belum_tercapai": 0
          }
        }
      ]
    }
    ```
  - *Optimasi query:* batch fetch `UjianHasil` (beserta status `ijazah` aktif) dan `UjianSnapshotMateri` untuk seluruh `santriIds` sekaligus agar bebas N+1.

### 6.4 Kalkulasi Auto-Range & Imutabilitas Snapshot Materi
- **`calculateMaterialRange(setoranList)`** (helper bersama untuk `getAutoRangeFromSetoran` dan `lockSnapshot`):
  - Hitung batas awal & akhir berdasarkan **posisi Al-Quran minimum dan maksimum** menggunakan `(start_surat_id, start_ayat)` & `(end_surat_id, end_ayat)` (bukan indeks `0` dan `length - 1` kronologis semata), sehingga setoran yang diinput tidak berurutan tetap menghasilkan rentang materi akurat.
  - Hitung `total_halaman`, `total_ayat`, `jumlah_hari_setor`, `rata_rata_setoran`, serta kalkulasi target (`target_expected`, `target_tercapai`, `target_belum_tercapai`, `target_satuan`) dari `santri.target`.
- **`POST /api/ujian/jadwal/:id_jadwal/lock-snapshot`**:
  - Terbatas pada santri target aktif (`deleted_at: null`, `status: "AKTIF"`) sesuai `jadwal.target_halaqah_ids` (atau seluruh santri aktif sekolah bila `null`).
  - **Perbaikan imutabilitas:** simpan baris `UjianSnapshotMateri` untuk **seluruh santri target**, termasuk santri dengan `0` setoran (`jumlah_setoran: 0`, `total_halaman: 0`, `total_ayat: 0`, `start_surat_id: null`, dst.). Dengan demikian, setoran *backdated* setelah snapshot dikunci tidak akan mengubah hasil `getAutoRangeFromSetoran`.
  - *Santri baru setelah lock:* bila seorang santri aktif bergabung/dipindahkan ke halaqah target **setelah** `is_snapshot_locked = true`, `submitExam` tetap mengizinkan penilaian dengan membuat snapshot satu kali pada saat submit (lalu terkunci permanen untuk santri tersebut).
  - Kembalikan `{ locked: true, santri_count, with_setoran_count, empty_setoran_count }`.
- **`GET /api/ujian/jadwal/:id_jadwal/kalkulasi/:id_santri`**:
  - Bila snapshot ada (termasuk yang `jumlah_setoran === 0`), kembalikan data snapshot **apa adanya** termasuk `target_expected`, `target_tercapai`, `target_belum_tercapai`, `target_satuan`, dan flag `is_snapshot_locked`.

### 6.5 Submit & Revisi Hasil Ujian
- **`POST /api/ujian/hasil`**:
  - Jalankan di dalam transaksi dengan `pg_advisory_xact_lock(40021, hash(id_jadwal, id_santri))`.
  - Pastikan jadwal berstatus `AKTIF` dan santri berada di cakupan `target_halaqah_ids` (bila disetel) serta lolos `ensureCanAccessUjianSantri`.
  - **Cegah duplikasi percobaan awal (`UTAMA` / `SUSULAN`):** jika `tipe_percobaan` bernilai `"UTAMA"` (default) atau `"SUSULAN"` dan sudah ada `UjianHasil` bertipe `UTAMA` atau `SUSULAN` untuk `(id_jadwal, id_santri)`, tolak dengan `409 Conflict` dan pesan jelas (arahkan ke Remedial atau Revisi). Tangani juga error Prisma `P2002` dari partial unique index `uq_ujian_hasil_awal_per_jadwal_santri` sebagai `409`.
  - **Validasi `REMEDIAL` (rantai linier):** wajib `id_parent_hasil` yang cocok `(id_sekolah, id_santri, id_jadwal)`, menunjuk **percobaan gagal terakhir** (`parent.is_lulus === false`, belum memiliki `remedial_hasil` anak, boleh berasal dari `UTAMA`, `SUSULAN`, maupun `REMEDIAL` sebelumnya). Dengan begitu riwayat remedial selalu linier dan hanya hasil paling akhir yang dapat direvisi.
  - **Validasi `questions` (`MULTI_SOAL` + `FORMULA`):**
    - Wajib array dengan panjang sama dengan `template.jumlah_soal` (kecuali bila `soal_acak_tanpa_detail === true` tetap wajib sesuai `jumlah_soal`, namun field surah/ayat boleh kosong).
    - Jika `!soal_acak_tanpa_detail`: validasi `start_surat_id` & `end_surat_id` (1–114), dukung **lintas surah** (`(start_surat_id, start_ayat) <= (end_surat_id, end_ayat)`), dan validasi `start_ayat <= surahMulai.jumlah_ayat` serta `end_ayat <= surahSelesai.jumlah_ayat` dari tabel `QuranSurah`.
  - **Bersihkan payload silang:** bila `template.metode_penilaian === "RUBRIK"`, abaikan/jangan simpan array `questions` dummy ke `UjianHasilDetail` (simpan 1 baris ringkasan snapshot cakupan materi saja).
  - **Perbaikan `soal_detail` untuk `SINGLE_PASS`:** simpan lengkap `start_juz`, `start_surat_id`, `start_ayat`, `end_juz`, `end_surat_id`, `end_ayat`, `total_halaman`, `total_ayat` agar riwayat ujian & Portal Wali tidak lagi menampilkan `undefined`.
  - Setelah transaksi sukses, kirim notifikasi in-app non-blocking (gagal notifikasi tidak menggagalkan transaksi hasil ujian).
- **`PUT /api/ujian/hasil/:id_hasil` (Revisi Hasil Ujian — Baru)**:
  - Body: `alasan_revisi` (wajib, min 5 karakter), `catatan?`, `input_data?`, `nilai_kriteria?`, `questions?`.
  - **Proteksi integritas:**
    - Tolak `400` bila jadwal sudah `DIBATALKAN`.
    - Tolak `400` bila jadwal sudah `SELESAI` **dan** pemanggil tidak memiliki izin `ujian:manage` (*Keputusan Rancangan:* penguji biasa hanya dapat merevisi selama jadwal `AKTIF`, sedangkan pengelola `ujian:manage` tetap dapat melakukan koreksi administratif pada jadwal `SELESAI` selama belum terbit Ijazah).
    - Tolak `409` bila hasil sudah digunakan untuk `IjazahHafalan` aktif (`deleted_at: null`).
    - Tolak `409` bila hasil ini sudah memiliki anak `remedial_hasil` (untuk mencegah inkonsistensi rantai remedial).
  - **Otorisasi:** `ujian:manage` atau penguji asli (`hasil.id_muhafiz === user.id` dengan izin `ujian:create`).
  - Hitung ulang `nilai_akhir`, `predikat`, `is_lulus` secara atomik; ganti detail jawaban / nilai rubrik dalam transaksi yang sama; set `updated_by = user.id`, `alasan_revisi`, dan increment `revisi_ke`.
  - Kembalikan juga `affected_rapor_count` (jumlah `Rapor` non-terhapus milik santri yang rentang periodenya mencakup `jadwal.tanggal_ujian`) agar UI mengingatkan admin untuk *regenerate* rapor `DRAFT` (rapor `PUBLISHED` tetap imutabel sebagai arsip).
  - Catat audit log `UPDATE_EXAM_RESULT` berisi ringkasan nilai **sebelum → sesudah** dan `alasan_revisi`.

### 6.6 Riwayat Santri & Laporan
- **`GET /api/ujian/hasil/santri/:id_santri`**:
  - Gunakan `ensureCanAccessUjianSantri` (memperbaiki celah fallback role admin).
  - Tambahkan select `formula_expression`, `aturan_kelulusan`, `tipe_ujian` pada `jadwal.template`, serta `id_jadwal`, `judul_jadwal`, `tanggal_ujian`, `status` pada `jadwal`.
  - Sertakan `tipe_percobaan`, `id_parent_hasil`, `revisi_ke`, `alasan_revisi`, `updated_by`, dan flag `sudah_ijazah` (dari `ijazah` aktif).
- **`GET /api/ujian/laporan`**:
  - Izinkan `ujian:view-own` dengan pembatasan otomatis ke halaqah binaan user (bila query mengirim `id_halaqah` di luar binaan → `403 Forbidden`).
  - Query filter lengkap: `id_template`, `id_jadwal`, `id_halaqah`, `id_muhafiz`, `tipe_percobaan`, `is_lulus`, `start_date`, `end_date`, `search`, `page` (default 1), `limit` (default 25, maks 100; atau `export=true` hingga 2000 baris untuk ekspor CSV/PDF).
  - Summary KPI dipisahkan secara tegas agar akurat (tidak terdistorsi remedial):
    - `total_percobaan`: jumlah seluruh baris `UjianHasil` sesuai filter
    - `total_peserta_jadwal`: jumlah pasangan `(id_jadwal, id_santri)` unik (menjadi pembagi `persentase_kelulusan` dan `rata_rata_nilai`)
    - `total_santri_unik`: jumlah `id_santri` berbeda pada hasil yang terfilter
    - `lulus`, `tidak_lulus`, `persentase_kelulusan`, `rata_rata_nilai`: dihitung dari **hasil terakhir terdeduplikasi per `(id_jadwal, id_santri)`**.
  - Kembalikan juga agregasi `rubrik_comparison` per kriteria langsung dari backend agar konsisten lintas halaman pagination (tidak hanya dari 25 baris halaman aktif).

### 6.7 Paritas Evaluator Formula Frontend–Backend
Kedua file (`HalaqahId/src/features/settings/modules/ujian/utils/evaluateFormula.ts` dan `halaqahid-be/src/modules/ujian/utils/expression-evaluator.ts`) wajib mengikuti kontrak identik:
1. **Operator minus unary (`u-`):** token `-` pada posisi awal ekspresi, setelah `(`, atau setelah operator `+ - * /` diperlakukan sebagai operator unary `u-` right-associative ber-precedence **3** (lebih tinggi dari `* /` ber-precedence 2 dan `+ -` ber-precedence 1). Contoh wajib sama:
   - `2 * -(3 + 1)` → `-8`
   - `100 + (-2 * salah)` dengan `salah=3` → `94`
   - `10 - -5` → `15`
2. **Kontrak konteks variabel ketat:**
   - Field bertipe `TEXTAREA` atau nilai kosong/non-numerik **tidak** dimasukkan ke konteks numerik (jangan mengonversi `""` menjadi `0` secara diam-diam di FE).
   - Mode `SINGLE_PASS`: hanya key polos `{ [key]: number }`.
   - Mode `MULTI_SOAL`: hanya key agregasi `{ total_[key], avg_[key], max_[key], min_[key] }`.
3. **Validasi variabel tak terdefinisi:** `validateFormulaSyntax` dan simulator `ExamTemplateForm` menampilkan peringatan (dan memblokir simpan saat `FORMULA` disimpan di backend) bila formula memuat token variabel yang tidak ada dalam daftar token yang diizinkan untuk `mode` + `input_schema` aktif.

---

## 7. Arsitektur UX & Spesifikasi Fungsional Frontend

Prinsip visual mengikuti `HalaqahId/DESIGN.md` (*"The Quiet Classroom"*):
- Tahfidz Green `#5ea500` ≤ 10% area layar (tombol utama, item/tab aktif, progress bar, focus ring).
- Netral *cool-whisper* (`#fafafa` sidebar, `#ffffff` kartu, `#f4f4f5` permukaan sekunder, `#e4e4e7` border 1px, `#09090b` teks utama, `#71717b` teks sekunder).
- Label *sentence-case*, tanpa *uppercase tracked eyebrows* berlebihan, tanpa *border-left* berwarna tebal, dan skeleton loader saat memuat data.
- Desain visual lengkap tersedia di `docs/designs/ujian-tahfidz-redesign.figcraft` (5 frame: 4 Desktop `1440×900` + 1 Mobile `390×844`).

### 7.1 Layar 1 — Pusat Ujian: Ruang Uji (`/ujian`, Desktop & Mobile)

```text
[ Desktop ≥ 1024px ]
┌─ Breadcrumb: Setoran & Hafalan > Ujian Tahfidz ──────────────────────────────────────────┐
├─ PageSubNav: Input Setoran | Tahfidz AI | Murajaah | [Ujian Tahfidz]                     ┤
├─ Tab Pusat Ujian: [Ruang Uji]  Jadwal & Peserta  Laporan & Analisis                      ┤
├─ Bar Jadwal: [Jadwal Aktif ▾] [Aktif] [Snapshot Terkunci]   [Tampilkan Mushaf 15 Baris]  ┤
├──────────────────┬───────────────────────────────────────────┬───────────────────────────┤
│ Antrean (12/20)  │ Kartu Konteks Santri & Snapshot Materi    │ Panel Mushaf 15 Baris     │
│ [Cari nama/NIS]  │ Ahmad Fauzan · NIS 2026001 · Halaqah Umar │ Hal. 582 · Juz 30         │
│ Semua|Blm|Rem|Lls│ An-Naba 1 → An-Nazi'at 46 · 4 Hlm · 12x   │ [‹]  [An-Naba ▾]  [›]     │
│ ▓▓▓▓▓▓░░░░ 60%   │ Target: 4/4 Hlm (Tercapai) · Utama        │ ───────────────────────── │
│                  │ ───────────────────────────────────────── │ (15 baris mushaf)         │
│ ● Ahmad   [Blm]  │ Form Penilaian Adaptif:                   │                           │
│ ! Bilal   [Rem]  │  • Rubrik Terbobot (slider + angka)       │ Rentang Soal #1:          │
│ ✓ Umar    [Lls]  │  • atau Single Pass (counter + preview)   │ An-Naba 1 → An-Naba 15    │
│ ✓ Zaid    [Lls]  │  • atau Multi-Soal (lintas surah 1–114)   │ [Terapkan ke Soal Aktif]  │
│                  │ Live Preview: 88.5 · Jayyid Jiddan · LULUS│                           │
│                  │ Catatan Penguji [textarea]                │                           │
│                  │ [Simpan Hasil]   [Simpan & Lanjut →]      │                           │
└──────────────────┴───────────────────────────────────────────┴───────────────────────────┘

[ Mobile < 1024px ]
┌─ Bar Jadwal Aktif ringkas ──────────────────┐
├─ [Antrean (12/20)]   [Mushaf 15 Baris]      ┤
├─ Kartu Konteks Santri & Snapshot (ringkas)  ┤
├─ Form Penilaian Adaptif (1 kolom penuh)     ┤
├─ Live Preview Nilai + Catatan Penguji       ┤
├─ Sticky Footer: [Simpan] [Simpan & Lanjut]  ┤
└─ Mobile Dock (4 item) ──────────────────────┘
```

**Aturan perilaku penting:**
- Jika santri terpilih berstatus `PERLU_REMEDIAL`: tampilkan banner konteks *"Percobaan Remedial dari Hasil #ID (Nilai sebelumnya: 64.5)"* dan isi `tipe_percobaan: "REMEDIAL"` + `id_parent_hasil` otomatis.
- Jika penguji mengklik **Revisi Hasil** pada santri yang sudah dinilai (dan belum terkunci Ijazah): tampilkan banner *"Mode Revisi (ke-N)"* dengan field wajib **Alasan Revisi**.
- Jika santri sudah dinilai dan Ijazah sudah diterbitkan: form beralih *read-only* dengan tautan `Lihat Ijazah →`.
- Jika `metode_penilaian === "RUBRIK"`: footer menampilkan `Metode: Rubrik Terbobot (KKM X)` — bukan `Rumus:` kosong.
- Setelah `Simpan & Lanjut →`: pindah otomatis ke santri `BELUM_DIUJI` berikutnya di antrean aktif (atau `PERLU_REMEDIAL` jika filter Remedial aktif).
- Komponen `ExamWorkspaceCore` digunakan bersama oleh `/ujian` dan tab *Ujian Tahfiz* di `InputSetoranPage`.

### 7.2 Layar 2 — Pusat Ujian: Jadwal & Peserta
- Switcher bulan + toggle tampilan **`Kalender | Daftar`** + tombol primer **`+ Buat Jadwal Ujian`** (khusus `ujian:manage`).
- Panel samping kanan menampilkan detail jadwal terpilih:
  - Status & transisi yang diizinkan saja (opsi ilegal seperti `SELESAI -> DRAFT` di-disable).
  - Target Halaqah (`Semua Halaqah` atau multi-select halaqah tertentu).
  - Kartu **Snapshot Materi Hafalan** (`Terkunci` / tombol `Kunci Snapshot` dengan konfirmasi dampak).
  - Saat `is_snapshot_locked || hasHasil`: input `template`, `tanggal_ujian`, `periode_start`, `periode_end`, dan `target_halaqah_ids` di-disable dengan penjelasan singkat, sedangkan `judul_jadwal`, `status` (transisi valid), dan `catatan` tetap bisa disimpan (dengan pengiriman string `YYYY-MM-DD` aman timezone).
  - Ringkasan progres peserta (`Lulus / Perlu Remedial / Belum Diuji / Susulan`) + tombol **`Buka Ruang Uji`** (langsung membuka tab Ruang Uji pada jadwal tersebut).

### 7.3 Layar 3 — Pusat Ujian: Laporan & Analisis Rubrik
- Bar filter lengkap: Jadwal, Templat, Halaqah (tersembunyi/terkunci bagi Muhafiz), Percobaan (`Semua | Utama | Remedial | Susulan`), Kelulusan (`Semua | Lulus | Tidak Lulus`), Pencarian santri, + tombol **`Ekspor PDF`** dan **`Ekspor CSV`**.
- 4 KPI ringkas yang akurat: *Santri Unik Teruji*, *Tingkat Kelulusan* (terdeduplikasi), *Perlu Remedial*, dan *Rata-rata Nilai*.
- Kartu **Perbandingan Capaian Kriteria Rubrik** bersumber dari agregasi backend (konsisten lintas halaman pagination).
- Tabel **Hasil Penilaian Santri** terpaginasi dengan badge percobaan (`Utama`, `Remedial`, `Susulan`), penanda revisi (`Revisi ke-1`), penanda `Ijazah Terbit`, serta aksi per baris:
  - `Detail` (drawer rincian soal/rubrik & histori remedial)
  - `Remedial` (muncul jika `is_lulus === false` dan jadwal masih `AKTIF`, membuka Ruang Uji mode remedial)
  - `Revisi` (muncul jika belum dipakai Ijazah aktif & belum punya anak remedial)

### 7.4 Layar 4 — Pengaturan Templat Ujian (`/kepala-muhafidz/settings/ujian`)
- Header dilengkapi tombol kembali ke Pengaturan dan tautan `Buka Pusat Ujian →`.
- Tabel templat menampilkan: Nama & Tipe Ujian, Metode (`Formula` / `Rubrik`), Mode Soal (`Single Pass` / `Multi-Soal`), KKM, Status (`Aktif` / `Nonaktif`), dan aksi: **Edit**, **Duplikat**, **Toggle Aktif/Nonaktif**, **Hapus**.
- Form Editor Templat 2 kolom:
  - **Kiri (Konfigurasi):** Preset cepat yang konsisten (*Ujian Pekanan — Single Pass*, *Ujian Bulanan — Multi-Soal*, *Tasmi' Kenaikan Juz — Rubrik*), Nama & Tipe, Filter Kategori Setoran, **Pemilih Metode Penilaian (`Formula` vs `Rubrik`)** lengkap dengan dropdown Rubrik bertipe `UJIAN` (+ tautan *"Kelola Rubrik →"*), **Pengaturan KKM & Batas Predikat** (bisa disesuaikan atau pakai default 90/80/70/60), Mode Soal & `jumlah_soal`, serta Editor Skema Input (khusus `FORMULA`).
  - **Kanan (Pratinjau & Uji Coba):**
    - Jika `FORMULA`: Kalkulator token variabel + validasi sintaks & variabel tak dikenal + **Sandbox Simulator** yang menampilkan seluruh nilai variabel input (bukan hardcode `total_salah_jali`) + hasil simulasi nilai, predikat, dan status Lulus/Tidak Lulus.
    - Jika `RUBRIK`: Pratinjau bobot & skala kriteria rubrik terpilih + **Sandbox Simulator Rubrik** real-time terhadap KKM.

---

## 8. Integrasi Lintas Modul

### 8.1 Progres Santri (`ExamHistoryTable.tsx`)
- Pasang `ExamHistoryTable` sebagai tab/seksi **Riwayat Ujian** pada `progres-santri-page.tsx` (di dalam panel detail santri atau drawer profil santri).
- Perbaiki bug:
  - `ujian-api.ts`: gunakan `nr.id_nilai` (bukan `nr.id_nilai_rubrik`), teruskan `formula_expression`, `tipe_percobaan`, `revisi_ke`, `id_parent_hasil`, dan `judul_jadwal`.
  - `ExamHistoryTable.tsx`: beri `key` pada wrapper baris (`<Fragment key={session.id_sesi_ujian}>`), tampilkan rentang materi `SINGLE_PASS` tanpa `undefined` (format `"Juz 30 · Hal. 1–4"` atau `"Al-Fatihah 1 → Al-Baqarah 5"`), tampilkan badge `Utama / Remedial / Susulan` dan indikator `Revisi ke-N`.

### 8.2 Rapor Santri (`rapor.repository.ts`, `rapor.service.ts`, `RaporPage.tsx`, `RaporPdfTemplate.tsx`)
- `findUjianHasilForRapor` & `findUjianHasilForRaporBatch`: tambahkan filter `status: { in: ["AKTIF", "SELESAI"] }` pada relasi `jadwal` agar jadwal `DRAFT` dan `DIBATALKAN` tidak ikut dihitung.
- `computeRaporSnapshot`: ubah `total_ujian_diikuti` menjadi `effectiveUjianList.length` **dan** simpan `hasil_ujian.list` dari `effectiveUjianList` (hasil terakhir terdeduplikasi per jadwal, ditambah properti `jumlah_percobaan: number` per jadwal) sehingga jumlah baris pada Modal/PDF Rapor selalu konsisten 1:1 dengan `total_ujian_diikuti` dan `total_ujian_lulus`.
- `RaporPage.tsx` (Modal Detail) & `RaporPdfTemplate.tsx`: tampilkan tabel **Rincian Hasil Ujian** dari `data_snapshot.hasil_ujian.list` (kolom: Ujian, Tanggal, Percobaan, Nilai, Predikat, Status).

### 8.3 Portal Wali (`portal.repository.ts`, `PortalUjianView.tsx`)
- `findHasilUjian`: tambahkan filter `jadwal: { deleted_at: null, status: { in: ["AKTIF", "SELESAI"] } }`.
- `PortalUjianView.tsx`: tampilkan badge percobaan (`Utama / Remedial / Susulan`), cakupan materi yang diujikan (`detail_jawaban` / snapshot surah-ayat), dan rincian soal `MULTI_SOAL` maupun nilai kriteria rubrik secara rapi.

### 8.4 Ijazah Tahfidz (`IjazahPage.tsx`, `ijazah.service.ts`)
- Pada dialog **Terbitkan Ijazah**, saat pengguna memilih `id_hasil_ujian`, otomatis isi awal (*pre-fill*) `predikat` dari `hasil_ujian.predikat` dan `total_juz` dari estimasi juz selesai/snapshot santri (pengguna tetap dapat mengubahnya sebelum terbit).
- Pastikan hasil ujian yang sudah dipakai menerbitkan ijazah aktif ditandai `[Sudah Terbit]` dan tidak dapat direvisi di modul Ujian.

### 8.5 Notifikasi In-App (`notifikasi.service.ts`)
Manfaatkan `sendNotification` (channel `IN_APP`, non-blocking / `try-catch` agar kegagalan notifikasi tidak membatalkan transaksi ujian). Resolusi penerima memeriksa user aktif (`deleted_at: null`, `status: "ACTIVE"`) yang memiliki `id_sekolah === jadwal.id_sekolah` **atau** afiliasi aktif di `UserSekolah` (`tanggal_selesai: null` atau `> now()`). Deep-link dibuat sesuai peran penerima (`/kepala-muhafidz/ujian?tab=ruang-uji&id_jadwal={id}` untuk `ADMIN`/`KOORDINATOR_TAHFIZ`/`SUPERADMIN`, dan `/muhafidz/ujian?tab=ruang-uji&id_jadwal={id}` untuk `MUHAFIZ`):
1. **Jadwal Diaktifkan (`DRAFT → AKTIF`):** kirim ke seluruh Muhafiz halaqah target (atau seluruh Muhafiz aktif sekolah bila `target_halaqah_ids` = `null`), memuat judul jadwal, tanggal ujian, dan deep-link sesuai peran.
2. **Hasil Ujian Perlu Remedial:** kirim ke `ADMIN` & `KOORDINATOR_TAHFIZ` sekolah (dan Muhafiz pembina halaqah bila penguji berbeda) saat hasil ujian disimpan dengan `is_lulus === false`.
3. **Revisi Hasil Ujian:** kirim ringkasan nilai lama → baru ke `ADMIN` & `KOORDINATOR_TAHFIZ` sekolah.

### 8.6 Tempat Sampah (`TrashPage.tsx`)
- Tambahkan tab **Templat Ujian** dan **Jadwal Ujian** (khusus role yang memiliki `ujian:manage`) untuk melihat & memulihkan data yang dihapus via soft-delete.

### 8.7 Sinkronisasi Dokumentasi
- Perbarui `halaqahid-be/ARCHITECTURE.md` (Bagian 12 — Examination System), `src/modules/ujian/docs/ujian.schemas.ts`, `src/modules/ujian/docs/ujian.docs.ts`, dan `DAFTAR_FITUR.md` agar seluruh nama field, enum (`StatusJadwal`, `TipeUjian`, `TipePercobaanUjian`), dan endpoint baru sesuai implementasi aktual.

---

## 9. Strategi Pengujian & Keputusan yang Diserahkan ke Builder

### 9.1 Cakupan Pengujian Wajib
- **Unit Test (FE & BE):**
  - Paritas evaluator formula `evaluateFormula.ts` ↔ `expression-evaluator.ts` (unary minus `2 * -(3 + 1)`, `100 + (-2 * salah)`, `10 - -5`, pembagian nol, kurung tak seimbang, prefix variabel `salah` vs `salah_jali`, penolakan `__proto__`/`constructor`).
  - Helper `calculateMaterialRange` (setoran diinput acak tidak berurutan, lintas surah, 0 setoran).
  - Transisi status jadwal & perbandingan kalender WIB.
  - Resolusi predikat kustom & fallback default.
- **Integration Test Backend (`vitest`):**
  - `lockSnapshot` menyimpan baris untuk santri 0 setoran dan setoran *backdated* setelah lock tidak mengubah hasil kalkulasi.
  - `submitExam`: tolak `409` duplikasi `UTAMA`; izinkan `REMEDIAL` dengan parent gagal; tolak `REMEDIAL` pada parent lulus; validasi `jumlah_ayat` & lintas surah `MULTI_SOAL`; abaikan `questions` saat metode `RUBRIK`.
  - `updateExamResult` (`PUT /hasil/:id`): berhasil hitung ulang & increment `revisi_ke` + catat audit log; tolak `409` bila sudah terbit Ijazah atau sudah memiliki anak remedial.
  - RBAC: Muhafiz hanya melihat jadwal/peserta/laporan halaqah binaannya (`403` saat mengakses halaqah lain).
  - `rapor.service`: deduplikasi `total_ujian_diikuti === effectiveUjianList.length` dan eksklusi jadwal `DIBATALKAN`/`DRAFT`.
  - `portal.repository`: eksklusi jadwal `DIBATALKAN`.
- **E2E / UI Smoke Test (`playwright`):**
  - Buat templat `RUBRIK` → buat jadwal → kunci snapshot → nilai 2 santri berurutan di Ruang Uji dengan *Simpan & Lanjut* → cek laporan & perbandingan rubrik → input remedial 1 santri → cek `ExamHistoryTable` di Progres Santri.

### 9.2 Keputusan yang Diserahkan ke Builder
- Nama file/folder sub-komponen baru di dalam `HalaqahId/src/features/ujian/` dan `halaqahid-be/src/modules/ujian/` selama mengikuti konvensi repositori.
- Library ekspor CSV/PDF pada Laporan Ujian (menggunakan `@react-pdf/renderer` dan utilitas `downloadBlob` yang sudah ada di repositori).
- Penentuan apakah halaman `/ujian` dan tab *Ujian Tahfiz* di `InputSetoranPage` berbagi satu hook `useExamWorkspace` dan komponen `ExamWorkspaceCore`.
- Bentuk detail komponen UI loading skeleton dan toast feedback selama konsisten dengan `DESIGN.md` dan `shadcn/ui` eksisting.
- Jumlah baris default per halaman pagination (`limit = 25`, opsi `10 | 25 | 50`).
