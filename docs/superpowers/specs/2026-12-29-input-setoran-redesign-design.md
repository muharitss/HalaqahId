# Rancangan Sistem & UI/UX: Input Setoran (Ruang Kerja Halaqah Terpadu)

- **Tanggal:** 29 Desember 2026
- **Status:** Draft — Menunggu persetujuan pengguna
- **Cakupan:** Frontend (`HalaqahId`) & Backend (`halaqahid-be`) — Ekosistem Input Setoran, Pengaturan Kategori Multi-Konten, dan Edit Setoran di Laporan
- **Route terkait:**
  - `/muhafidz/setoran` & `/kepala-muhafidz/setoran`
  - `/muhafidz/setoran/mushaf` & `/kepala-muhafidz/setoran/mushaf` (tetap dipertahankan)
  - `/muhafidz/setoran/laporan` & `/kepala-muhafidz/setoran/laporan`
  - `/kepala-muhafidz/settings/kategori`
- **Acuan visual:** `HalaqahId/DESIGN.md` (*"The Quiet Classroom"*)

---

## 1. Ringkasan, Masalah Saat Ini & Tujuan

Halaman **Input Setoran** saat ini sudah memiliki fondasi yang kuat: form dinamis dengan *custom fields*, *Smart Mode* (otomatis mendeteksi Tambah vs Edit berdasarkan kombinasi santri, sesi, kategori, dan tanggal), penilaian **Rubrik** berbobot, draf otomatis di `sessionStorage`, antrean offline (*offline mutation queue*), pemilih ayat lewat Mushaf 15 baris, serta handoff URL dari Tahfidz AI.

Namun, hasil audit terhadap kode frontend (`HalaqahId`) dan backend (`halaqahid-be`) menemukan **empat kelompok celah utama** yang membuat pengalaman menyimak di kelas belum optimal:

1. **Ritme menyimak di kelas belum didukung:**
   - Muhafiz tidak dapat melihat daftar antrean santri beserta status *Sudah Setor / Belum Setor* di sesi aktif maupun status absensinya hari ini.
   - Tidak ada ringkasan **setoran terakhir** maupun **target harian/mingguan/bulanan** santri di layar input.
   - Pemilih santri masih berupa dropdown standar tanpa pencarian; setelah menyimpan satu setoran, muhafiz harus membuka dropdown lagi dan mencari santri berikutnya dari awal.
2. **Alur Mushaf & Tahfidz AI masih terpisah halaman:**
   - Menekan **"Pilih dari Mushaf"** mengalihkan muhafiz keluar ke route `/setoran/mushaf` dengan mengandalkan round-trip `sessionStorage` untuk draf form.
   - Tahfidz AI berada di halaman terpisah (`/tahfidzai`), sehingga saat menyimak langsung muhafiz harus bolak-balik antarhalaman dan tidak bisa meneruskan rekaman suara AI langsung sebagai lampiran audio setoran.
3. **Fondasi backend & database sudah siap, tetapi belum hadir di UI atau belum tersambung ke API setoran:**
   - Kolom `taqwim` (jumlah kesalahan) sudah dipakai di Dashboard, Progres Santri, dan PDF Laporan, tetapi belum memiliki input di `SetoranForm.tsx`.
   - Dukungan kategori non-Al-Quran (`HADITS`, `DOA_DZIKIR`, `MATAN`, `CUSTOM`) sudah ada di skema `KategoriSetoranSekolah.jenis_konten` dan validasi `setoran-crud.service.ts` (`nama_kitab`, `nomor_hadits`, `judul_materi`), tetapi UI form dan Pengaturan Kategori masih kaku hanya untuk Al-Quran, serta `sekolah.service.ts` masih membatasi maksimal **2 kategori aktif** per sekolah.
   - Tabel `SetoranKesalahanAyat` (`LUPA`, `TAJWID`, `MAKHRAJ`, `HARAKAT`, `WAQAF`) dan `SetoranAudio` (terenkripsi, pre-signed S3/R2) sudah ada di Prisma (`TahfidzFeatures.prisma`), namun belum disambungkan ke endpoint CRUD setoran.
4. **Pengalaman edit yang tidak seragam:**
   - Mengedit setoran dari halaman Laporan (`LaporanTablePro.tsx`) memakai pop-up `EditSetoranModal.tsx` terpisah yang terbatas (tanpa Mushaf, tanpa Rubrik yang seragam, tanpa multi-konten, tanpa kesalahan ayat/audio, bahkan masih memuat typo `"Referi Juz"`).

**Tujuan perancangan ulang ini:** mengubah Input Setoran menjadi **Ruang Kerja Halaqah Terpadu (*Split Workspace*)** yang cepat untuk menyimak 15–30 santri dalam satu sesi sekaligus mendalam untuk evaluasi bacaan, menyambungkan seluruh fondasi backend yang sudah tersedia tanpa migrasi database baru, serta menyeragamkan satu komponen inti form (`SetoranFormCore`) untuk Input Setoran maupun Edit Setoran di Laporan.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Antrean santri real-time per sesi & tanggal** dengan status *Sudah / Belum Setor*, status absensi hari ini, pencarian cepat nama/NIS, filter status, progress bar sesi, dan alur *"Simpan & Santri Berikutnya"* (*auto-advance*).
- **Kartu konteks santri** menampilkan setoran terakhir untuk kategori aktif, tombol 1-klik **"Lanjutkan dari terakhir"**, serta progres target hafalan santri pada periode aktif.
- **Mushaf 15 baris & Tahfidz AI tersedia langsung di dalam ruang kerja** sebagai panel samping kanan di desktop (≥1024px) atau laci layar penuh (*full-screen drawer*) di mobile (<1024px), tanpa pindah route dan tanpa kehilangan draf.
- **Penandaan kesalahan per ayat** (`LUPA`, `TAJWID`, `MAKHRAJ`, `HARAKAT`, `WAQAF`) dari Mushaf, dari Tahfidz AI, maupun input manual inline; otomatis tersinkron dengan `taqwim` (jumlah kesalahan).
- **Lampiran rekaman audio setoran terenkripsi** (rekam langsung, unggah file, atau pakai ulang rekaman dari Tahfidz AI) dengan pemutaran inline via *pre-signed download URL* berbatas waktu.
- **Dukungan penuh kategori multi-konten** (`QURAN`, `HADITS`, `DOA_DZIKIR`, `MATAN`, `CUSTOM`) di Pengaturan Kategori, Input Setoran, Edit Setoran, dan tampilan Laporan/Riwayat.
- **Single Source of Truth:** satu komponen `SetoranFormCore` digunakan bersama oleh Input Setoran dan Edit Setoran di Laporan (`EditSetoranSheet`).
- **Zero Prisma schema migration:** seluruh fitur memanfaatkan tabel dan kolom yang sudah ada di skema Prisma saat ini (`Setoran`, `KategoriSetoranSekolah`, `SetoranKesalahanAyat`, `SetoranAudio`, `TargetSekolah`, `Absensi`).

### Non-Goals
- Merombak `DynamicExamForm.tsx` pada tab **Ujian Tahfiz** — tab tersebut tetap berada di navigasi atas sebagaimana adanya.
- Menghapus halaman standalone `/tahfidzai` atau route `/setoran/mushaf` — keduanya tetap aktif dan kompatibel (handoff URL dari `/tahfidzai` ke Input Setoran tetap didukung penuh).
- Menyimpan file blob audio mentah di antrean offline IndexedDB — lampiran audio bersifat *online-only*, sedangkan data teks setoran (termasuk `taqwim`, field multi-konten, dan `kesalahan_ayat`) tetap mendukung *offline sync*.
- Membangun penilaian tajwid/makhraj akustik otomatis — penandaan tajwid/makhraj tetap dilakukan manual oleh muhafiz.

### Anti-Goals
- Memaksa tampilan 3 kolom terbuka sekaligus di laptop kecil — panel kiri dan panel kanan wajib dapat dilipat/toggle agar area form utama selalu lega.
- Memelihara dua implementasi form yang berbeda antara Input Setoran dan Edit Laporan.
- Mengekspos `storage_key` mentah atau URL publik statis untuk rekaman audio setoran — seluruh akses unduh/putar wajib melalui *pre-signed URL* berotorisasi dengan TTL singkat.
- Melanggar estetika tenang `HalaqahId/DESIGN.md` dengan bayangan tebal, warna hijau Tahfidz berlebihan (>10% area layar), atau elemen dekoratif yang mengganggu fokus menyimak.

---

## 3. Pendekatan yang Dipertimbangkan & Keputusan

| Pendekatan | Deskripsi | Trade-off | Status |
|---|---|---|---|
| **Pendekatan 1: Ruang Kerja Halaqah Terpadu (*Split Workspace*)** | Satu ruang kerja 3-zona yang menyatukan Bar Sesi global, Panel Kiri Antrean Santri (bisa dilipat), Form Inti Adaptif di tengah dengan Kartu Konteks, serta Panel Kanan Mushaf / Tahfidz AI (toggle eksklusif; laci penuh di mobile). Satu `SetoranFormCore` untuk Input & Edit Laporan. | Perombakan tata letak paling besar dibanding kartu tunggal saat ini; memerlukan disiplin kepadatan ruang dan kontrol buka-tutup panel agar laptop kecil tetap nyaman. | **Dipilih** |
| **Pendekatan 2: Penyempurnaan Form Tunggal (*Enhanced Single-Card + Overlay*)** | Mempertahankan satu kartu di tengah, mengganti dropdown santri dengan combobox pencarian, dan membuka Mushaf/Tahfidz AI sebagai overlay. | Perubahan lebih ringan, tetapi tidak memberi visibilitas antrean kelas sekilas dan di desktop tidak memungkinkan melihat Mushaf sambil mengisi rubrik atau catatan secara bersamaan. | Ditolak |
| **Pendekatan 3: Mode Ganda (*Mode Rekap Cepat + Mode Simak Mendalam*)** | Dua mode kerja terpisah (tabel rekap massal dan layar penuh evaluasi satu santri). | Memerlukan pemeliharaan dua UI input berbeda yang rawan tidak sinkron dengan Smart Mode, Rubrik, Field Kustom, dan offline queue. | Ditolak |

**Alasan pemilihan:** Pengguna memilih Pendekatan 1 karena menyelesaikan kebutuhan kecepatan menyimak di kelas sekaligus kedalaman evaluasi bacaan dalam satu alur kerja utuh tanpa menduplikasi antarmuka form.

---

## 4. Arsitektur UX & Spesifikasi Fungsional

### 4.1 Tata Letak Responsif

```text
[ Desktop ≥ 1024px ]
┌─ Tab: [Setoran Harian] [Ujian Tahfiz] ──────────────────────────────────────────────────┐
├─ Bar Sesi: [Halaqah*] [Sesi Halaqah] [Kategori · badge] [Tanggal]   [Mushaf] [Tahfidz AI]─┤
├───────────────────┬───────────────────────────────────────┬─────────────────────────────┤
│ Antrean (8/15) ◄  │ Kartu Konteks Santri                  │ Panel Bantu (1 aktif/waktu) │
│ [Cari nama/NIS..] │ Terakhir: Al-Mulk 1–10 (28 Des)       │                             │
│ [Semua|Belum|Sdh] │ Target: 12/15 baris   [Lanjutkan →]   │ • MushafPanel (15 baris):   │
│ ▓▓▓▓▓▓░░░░░ 53%   │ ───────────────────────────────────── │   Mode [Pilih Rentang] |    │
│                   │ SetoranFormCore                       │   Mode [Tandai Kesalahan]   │
│ ● Ahmad   [Hadir] │ • Materi Adaptif (Quran/Hadits/dll)   │   — atau —                  │
│ ✓ Bilal   [Hadir] │ • Taqwim (− 0 +) & Kesalahan per Ayat │ • TahfidzAiPanel:           │
│ ✓ Umar    [Hadir] │ • Rubrik Scoring (jika ada)           │   Rekam/Verifikasi +        │
│ ○ Zaid    [Izin]  │ • Audio Setoran (opsional)            │   [Terapkan ke Form]        │
│                   │ • Field Kustom & Keterangan           │   (termasuk blob audio)     │
│                   │ [Simpan]   [Simpan & Lanjut →]        │                             │
└───────────────────┴───────────────────────────────────────┴─────────────────────────────┘
* Filter Halaqah opsional hanya tampil untuk Admin / Koordinator Tahfiz multi-halaqah.

[ Mobile < 1024px ]
┌─ Tab: [Setoran Harian] [Ujian Tahfiz] ────┐
├─ Bar Sesi ringkas (2 baris) ──────────────┤
├─ [Antrean (8/15)]  [Mushaf]  [Tahfidz AI] ┤
├─ Kartu Konteks Santri (ringkas) ──────────┤
├─ SetoranFormCore (1 kolom penuh) ─────────┤
│  (Antrean = bottom sheet;                 │
│   Mushaf & AI = full-screen drawer)       │
├─ Sticky Footer: [Simpan] [Simpan & Lanjut]┤
└───────────────────────────────────────────┘
```

### 4.2 Bar Sesi Global (*Top Session Bar*)
- Memuat kontrol konteks sesi bersama:
  - **Halaqah** (opsional, khusus role dengan akses lintas halaqah seperti Admin/Koordinator Tahfiz; default *Semua Halaqah* atau halaqah pertama sesuai filter URL).
  - **Sesi Halaqah** (terfilter sesuai halaqah aktif). Bila hari pada tanggal terpilih tidak termasuk `sesi.hari`, tampilkan peringatan jadwal dan **tetap blokir submit** (mengikuti validasi backend yang sudah ada di `setoran-crud.service.ts`).
  - **Kategori Setoran** (menampilkan label kategori + badge ringkas jenis konten seperti `Al-Quran`, `Hadits`, `Matan`, serta indikator ikon bila kategori tertaut dengan Rubrik).
  - **Tanggal Setoran** (default hari ini sesuai timezone sekolah).
- Tombol toggle panel kanan di sisi kanan bar sesi:
  - **`Mushaf`** dan **`Tahfidz AI`** bersifat eksklusif (*radio toggle*: membuka satu otomatis menutup yang lain).
  - Keduanya dinonaktifkan (*disabled*) dengan tooltip `"Tersedia untuk kategori Al-Quran"` saat `kategori.jenis_konten !== "QURAN"`.
  - Tombol **`Tahfidz AI`** dibungkus `<FeatureGate code="AI_VERIFIKASI">`.
- Memilih/mengganti **Sesi**, **Kategori**, atau **Tanggal** akan memuat ulang `GET /api/setoran/workspace-context` dan memicu pengecekan Smart Mode untuk santri yang sedang dipilih.

### 4.3 Panel Kiri — Antrean Santri (`SantriQueuePanel`)
- **Desktop:** lebar tetap `280px`, dapat dilipat (*collapsible*) ke tombol ringkas `Antrean (8/15)` untuk memperluas area form (khususnya saat panel kanan Mushaf/AI sedang dibuka di layar laptop 1280px).
- **Mobile:** dibuka sebagai *bottom-sheet / drawer* dari chip `Antrean (8/15)`.
- **Kontrol di dalam panel:**
  - Pencarian cepat berdasarkan nama santri atau NIS (`nomor_induk_santri`).
  - Filter segmen: `Semua` | `Belum Setor` | `Sudah Setor` (status dihitung berdasarkan kombinasi `id_sesi`, `tanggal`, dan `id_kategori` aktif).
  - *Progress bar* ringkas `X / Y santri selesai` untuk kategori & sesi aktif.
- **Setiap baris santri menampilkan:**
  - Nama santri (dan nama halaqah kecil bila Admin menampilkan semua halaqah).
  - Indikator status setoran untuk `(sesi, tanggal, kategori aktif)`: `Belum` (titik netral) atau `Sudah` (centang hijau Tahfidz).
  - Badge kecil jumlah setoran hari ini lintas kategori bila `total_setoran_hari_ini > 0` dan berbeda dari kategori aktif.
  - Badge status **Absensi hari ini** bila sudah tercatat (`Hadir`, `Terlambat`, `Izin`, `Sakit`, `Alfa`); tidak menampilkan badge bila belum diabsen (`null`).
- **Interaksi:**
  - Klik santri berstatus `Belum` → memilih santri tersebut dalam mode **Tambah**.
  - Klik santri berstatus `Sudah` → memilih santri tersebut dan otomatis memuat data lama dalam mode **Edit** (Smart Mode).
- **Aturan Auto-Advance (`"Simpan & Santri Berikutnya"`):**
  - Setelah penyimpanan sukses (baik online maupun masuk antrean offline), kursor berpindah ke santri berikutnya sesuai urutan antrean yang memenuhi:
    1. Berstatus `Belum Setor` untuk `(sesi, tanggal, kategori aktif)`, dan
    2. Status absensinya `HADIR`, `TERLAMBAT`, atau `null` (belum diabsen).
  - Santri berstatus `IZIN`, `SAKIT`, atau `ALFA` otomatis dilewati saat *auto-advance*, tetapi tetap dapat diklik manual kapan saja.
  - Jika tidak ada lagi santri yang memenuhi syarat (semua selesai), tampilkan toast ringkas *"Semua santri aktif di sesi ini sudah setor"* dan bersihkan isian materi form atau tetap di santri terakhir dalam mode Edit.
  - Tombol `"Simpan"` biasa tetap tersedia di sebelah `"Simpan & Lanjut →"` bagi muhafiz yang ingin tetap di santri yang sama (mis. memperbaiki catatan).

### 4.4 Kartu Konteks Santri (`SantriContextCard`)
Muncul ringkas di bagian atas area form begitu santri dipilih:
1. **Setoran Terakhir** untuk kategori aktif: menampilkan ringkasan materi (mis. `Al-Mulk 1–10` atau `Arbain Nawawi No. 12`) + tanggal setoran, atau teks *"Belum ada riwayat di kategori ini"*.
2. **Tombol 1-klik `"Lanjutkan dari terakhir"`** (tampil bila ada setoran terakhir):
   - **Untuk `QURAN`:**
     - Jika `end_ayat < totalAyatSurah(end_surat_id)` → isi `surat_mulai = surat_selesai = end_surah`, `ayat_mulai = ayat_selesai = end_ayat + 1`.
     - Jika `end_ayat === totalAyatSurah(end_surat_id)`:
       - Bila `arah` target santri adalah `MUNDUR` dan `end_surat_id > 1` → maju ke surah `end_surat_id - 1` ayat `1`.
       - Selain itu (`MAJU`, `BEBAS`, atau tanpa target), bila `end_surat_id < 114` → maju ke surah `end_surat_id + 1` ayat `1`.
       - Bila sudah di ujung batas (`114` untuk maju atau `1` untuk mundur), tampilkan info bahwa surah terakhir telah selesai dan tidak menimpa form.
     - `juz` otomatis dihitung ulang dari `surat_mulai` & `ayat_mulai`.
   - **Untuk `HADITS`:** salin `nama_kitab` terakhir; bila `nomor_hadits` terakhir berupa angka bulat murni (mis. `"12"`), otomatis isi `"13"`.
   - **Untuk `MATAN` / `DOA_DZIKIR` / `CUSTOM`:** salin `nama_kitab` (bila ada) dan biarkan `judul_materi` siap dilengkapi muhafiz.
3. **Ringkasan Target Santri** (tampil bila santri memiliki `TargetSekolah` aktif): nama target, nilai & satuan target, serta progres periode aktif (mis. `12 / 15 baris hari ini` untuk `HARIAN`, `4 / 5 halaman minggu ini` untuk `MINGGUAN`, atau `1 / 1 juz bulan ini` untuk `BULANAN`). *Keputusan desain:* jika target bertipe `SEMESTER` atau `GLOBAL`, cukup tampilkan label target (tanpa kalkulasi agregasi semester/global di `workspace-context` agar query tetap cepat dan ringan).

### 4.5 Form Setoran Adaptif (`SetoranFormCore`) — *Single Source of Truth*
Komponen `SetoranFormCore` menerima prop `mode: "workspace" | "edit-sheet"` dan dipakai bersama oleh halaman **Input Setoran** dan panel **Edit Setoran di Laporan**.

#### A. Field Materi Adaptif (`kategori.jenis_konten`)
| `jenis_konten` | Field yang ditampilkan & divalidasi | Aturan wajib |
|---|---|---|
| `QURAN` | Referensi Juz (1–30, *auto-sync* dari surah & ayat awal; dapat diubah manual untuk loncat cepat), Surah Awal & Ayat Awal, Surah Akhir & Ayat Akhir (dengan validasi jumlah ayat & urutan mushaf), info seleksi Mushaf (halaman, baris, sebagian ayat/kata), indikator validasi urutan bila `perlu_validasi_urutan = true`. | `juz`, `surat_mulai`, `ayat_mulai`, `surat_selesai`, `ayat_selesai` |
| `HADITS` | `nama_kitab`, `nomor_hadits`, `judul_materi` (opsional). | Minimal `nama_kitab` **atau** `nomor_hadits` |
| `MATAN` | `nama_kitab` (opsional), `judul_materi` (contoh: *Bait 1–10 Tuhfatul Athfal*). | `judul_materi` |
| `DOA_DZIKIR` | `judul_materi` (contoh: *Doa Sebelum Tidur*). | `judul_materi` |
| `CUSTOM` | `judul_materi`. | `judul_materi` |

Saat kategori diubah pada mode **Tambah**, skema validasi Zod menyesuaikan dinamis dengan `jenis_konten` dan field milik jenis konten lain tidak dikirim dalam payload submit. Pada mode **Edit** (baik melalui Smart Mode maupun `EditSetoranSheet`), pilihan kategori difilter hanya pada kategori yang memiliki `jenis_konten` sama (perpindahan lintas `jenis_konten` ditolak server dengan `400 Bad Request` agar tidak meninggalkan data progres/kesalahan lama yang tidak relevan; bila salah jenis konten, muhafiz menghapus dan mencatat ulang).

#### B. Taqwim & Daftar Kesalahan per Ayat
- **Taqwim (Jumlah Kesalahan):** kontrol stepper `−` `[angka]` `+` (integer ≥ 0, opsional). Pewarnaan konsisten dengan Dashboard & PDF: `0` = hijau (*Lancar*), `1–2` = amber, `≥3` = merah/oranye.
- **Daftar Kesalahan per Ayat** (khusus `QURAN`):
  - Menampilkan daftar chip/kartu ringkas berisi `Surah:Ayat`, label jenis kesalahan (`Lupa`, `Tajwid`, `Makhraj`, `Harakat`, `Waqaf`), catatan singkat (maks 200 karakter), dan tombol hapus.
  - Tombol **"+ Tandai Kesalahan"** inline memungkinkan muhafiz menambah kesalahan (memilih ayat dalam rentang setoran atau surah+ayat, memilih jenis kesalahan, catatan opsional) tanpa wajib membuka panel Mushaf.
  - Jika ayat yang sama diberi beberapa jenis kesalahan berbeda, semuanya diperbolehkan; setiap item menyimpan `id_ayat_global` (atau pasangan `surat_id` + `nomor_ayat` yang di-resolve ke `id_ayat_global`).
- **Aturan Sinkronisasi `kesalahan_ayat` ↔ `taqwim`:**
  - Gunakan state internal `isTaqwimManualOverride` (default `false`; saat memuat data Edit yang sudah ada, bernilai `true` jika `data.taqwim !== (data.kesalahan_ayat?.length ?? 0)`).
  - Selama `isTaqwimManualOverride === false`, setiap penambahan/penghapusan `kesalahan_ayat` otomatis memperbarui `taqwim = kesalahan_ayat.length` (bila daftar kembali kosong dan awalnya `taqwim` kosong/0, set ke `0` jika user pernah menandai lalu menghapus, atau `undefined` bila belum pernah disentuh).
  - Saat user mengubah angka `taqwim` secara manual (ketik atau klik stepper), `isTaqwimManualOverride` berubah menjadi `true` agar angka tidak tertimpa.
  - Ketika `isTaqwimManualOverride === true` dan `taqwim !== kesalahan_ayat.length`, tampilkan tombol tautan kecil `"Samakan dengan daftar (N)"` yang mengembalikan nilai `taqwim` ke jumlah item dan mereset flag ke `false`.

#### C. Penilaian Rubrik, Field Kustom & Keterangan
- **`RubrikScoring`** tetap muncul otomatis ketika fitur `RUBRIK` aktif dan kategori memiliki rubrik tertaut.
- **`DynamicFields`** tetap merender field kustom sekolah dari `form_setoran_config`.
- **`KeteranganInput`** tetap tersedia untuk catatan umum setoran.

#### D. Lampiran Audio Setoran (`SetoranAudioField`)
- Seksi ringkas dan opsional di dalam `SetoranFormCore` (maksimal **3 audio** per setoran, termasuk audio tersimpan + audio baru yang akan diunggah).
- **Rekam langsung:** menggunakan ulang hook `useAudioRecorder` dari `tahfidz-ai` (timer, indikator level suara, mulai/berhenti, preview `<audio>` inline).
- **Unggah file:** menerima `audio/webm`, `audio/mpeg`, `audio/mp4`, `audio/ogg`, `audio/wav`, `audio/flac` dengan batas maksimal **20 MB** per file.
- **Pakai ulang rekaman Tahfidz AI:** bila user menerapkan hasil dari `TahfidzAiPanel` dengan opsi lampirkan audio aktif, `lastAudioBlob` masuk sebagai draf audio tertunda dengan badge *"Dari Tahfidz AI"* tanpa perlu merekam ulang.
- **Alur upload saat simpan (online):**
  1. Untuk setiap audio baru (blob/file), panggil `POST /api/murajaah/audio/presign` (endpoint yang sudah ada di backend) untuk mendapatkan `uploadUrl` dan `storageKey`.
  2. Lakukan `PUT` langsung ke `uploadUrl` dengan `Content-Type` yang sesuai.
  3. Kirim metadata `{ storage_key, mime_type, duration_sec }` di dalam field `audio_records` pada `POST /api/setoran` atau `PATCH /api/setoran/:id`.
  4. *Keputusan desain:* jika upload salah satu file audio gagal sebelum submit, batalkan submit setoran dan tampilkan pesan error yang jelas agar user dapat mencoba ulang atau melepas lampiran audio; bila upload berhasil namun request `POST/PATCH /api/setoran` gagal, draf teks dan file audio tetap tertahan di state form agar tidak hilang saat retry.
- **Pada mode Edit:**
  - Menampilkan daftar `audio_records` yang sudah tersimpan (format, durasi, tanggal unggah).
  - Tombol **Putar** bersifat *lazy*: memanggil `GET /api/setoran/:id/audio/:audioId/url` saat pertama kali diklik (atau jika TTL URL 5 menit sudah habis), lalu memutar audio di `<audio>` inline.
  - Tombol **Hapus** menandai `audioId` ke daftar `remove_audio_ids` (dengan opsi *Batalkan hapus* sebelum simpan); penghapusan di database baru dieksekusi saat tombol **Perbarui** ditekan.
- **Saat Offline (`!navigator.onLine`):** kontrol rekam/unggah audio dinonaktifkan dengan pesan informatif *"Lampiran audio memerlukan koneksi internet; data setoran tetap dapat disimpan offline."*
- **Saat Storage S3/R2 Belum Terkonfigurasi:** bila server mengembalikan `audio_storage_configured: false` di `workspace-context`, kontrol rekam/unggah audio dinonaktifkan secara anggun dengan keterangan *"Penyimpanan audio belum diaktifkan pada server ini"* agar aplikasi tetap stabil dan tidak memunculkan error runtime.
- **Akses Audio (Keputusan Pengguna):** Full akses tanpa gating persetujuan `AUDIO_SETORAN` di alur Input Setoran maupun Tahfidz AI (pengelolaan administratif persetujuan tetap berada di menu Privasi secara terpisah; kontrol keamanan tetap mengandalkan otorisasi peran/halaqah, validasi prefix tenant/sekolah pada `storage_key`, dan *pre-signed URL* TTL 5 menit).

#### E. Draf Otomatis & Smart Mode
- Draf teks tetap disimpan *user/school-scoped* di `sessionStorage` untuk melindungi dari refresh tak sengaja.
- Karena Mushaf dan Tahfidz AI kini terbuka langsung sebagai panel/drawer di dalam halaman, alur bolak-balik Mushaf/AI **tidak lagi bergantung** pada round-trip `sessionStorage`.
- `useSmartSetoranMode` tetap menjadi penentu mode `idle | create | edit` untuk kombinasi `(id_santri, id_sesi, id_kategori, tanggal_setoran)` dan mencegah *race condition* dengan `AbortController`.

### 4.6 Panel Bantu Kanan — `MushafPanel` & `TahfidzAiPanel`

#### A. `MushafPanel`
- Merender `MushafViewer` secara inline (tanpa `createPortal`) di panel kanan desktop (lebar fleksibel `minmax(400px, 46vw)` atau toggle *"Perluas / Layar Penuh"*) dan sebagai *full-screen drawer* di mobile.
- Saat dibuka tanpa seleksi aktif, otomatis melompat ke halaman terakhir santri (`setoran_terakhir.end_page`) atau halaman `surat_mulai` yang sedang terisi di form.
- Toolbar menyediakan dua mode kerja yang jelas:
  1. **`Pilih Rentang`** *(default)*: klik kata/ayat awal lalu ayat akhir → langsung memperbarui `surat_mulai`, `ayat_mulai`, `surat_selesai`, `ayat_selesai`, `juz`, dan metadata baris/halaman/word-range di form secara *live*.
  2. **`Tandai Kesalahan`**: klik ayat mana saja di halaman mushaf → muncul popover ringkas memilih jenis kesalahan (`Lupa`, `Tajwid`, `Makhraj`, `Harakat`, `Waqaf`) + catatan opsional → langsung menambahkan item ke `kesalahan_ayat` di form dan menyinkronkan `taqwim`.
- Ayat yang sudah memiliki kesalahan pada form ditampilkan dengan garis bawah/indikator warna halus di `MushafViewer` (sesuai kode warna: `Lupa` merah, `Tajwid`/`Makhraj` amber, `Harakat`/`Waqaf` biru/ungu lembut).

#### B. `TahfidzAiPanel`
- Menggunakan ulang hook `useTahfidzAi` yang sudah ada.
- Konteks awal otomatis mengikuti form: `santriId` dari santri aktif; bila `surat_mulai` & `ayat_mulai` sudah terisi di form (mis. lewat tombol *"Lanjutkan dari terakhir"*), panel default ke mode **`Verifikasi Target`** dengan rentang tersebut, dan bila masih kosong default ke mode **`Deteksi Suara`**.
- Menyediakan tombol 1-klik **`"Terapkan ke Form"`** dengan pilihan ringkas:
  - Menyalin rentang surah & ayat terdeteksi ke form (dan `juz` otomatis).
  - Mengonversi `manualTags` menjadi item `kesalahan_ayat` (resolusi `id_ayat_global` dari korpus lokal/surah+ayat; bila tipe tag tidak cocok persis dengan enum `JenisKesalahan`, gunakan pemetaan eksplisit ke salah satu dari 5 enum `LUPA | TAJWID | MAKHRAJ | HARAKAT | WAQAF`).
  - Menyalin ringkasan evaluasi AI ke kolom `keterangan` dengan opsi **Tambahkan** *(append)* atau **Ganti** *(replace)*.
  - Checkbox default aktif **`"Lampirkan rekaman audio ini ke setoran"`** (dinonaktifkan jika offline atau kuota 3 audio penuh): meneruskan `lastAudioBlob` langsung ke `SetoranAudioField` tanpa merekam ulang.
- Kompatibilitas handoff URL dari halaman standalone `/tahfidzai` (`?surahId=...&ayatMulai=...&surahAkhirId=...&ayatSelesai=...&santriId=...&catatan=...`) tetap dipertahankan di `useDraftManager.ts`.

### 4.7 Penyeragaman Edit Setoran & Tampilan Laporan/Riwayat
- **`EditSetoranSheet.tsx` menggantikan `EditSetoranModal.tsx`:**
  - *Sheet / Drawer* lebar `680px` di desktop dan layar penuh di mobile.
  - Merender `SetoranFormCore` dalam mode `edit-sheet`, lengkap dengan tombol buka drawer Mushaf (khusus `QURAN`), dukungan multi-konten, Taqwim, Kesalahan per Ayat, Rubrik, Field Kustom, dan Audio.
  - Saat sheet dibuka dari tabel Laporan, memuat detail penuh via `GET /api/setoran/:id` agar `kesalahan_ayat`, `audio_records`, dan `nilai_kriteria` terbaru selalu akurat (karena endpoint `/all` hanya mengembalikan jumlah ringkas). Untuk setoran multi-juz yang terpecah menjadi beberapa baris, `EditSetoranSheet` mengedit baris `id_setoran` yang dipilih secara langsung.
  - Memperbaiki typo `"Referi Juz"` dan menyelaraskan label `"Referensi Juz Utama"` serta validasi Zod dengan Input Setoran.
- **Tampilan sel materi di `SantriAccordion.tsx`, `LaporanTablePro.tsx`, dan `HistoryTable.tsx`:**
  - Helper tampilan bersama (`formatSetoranMateri(setoran)`):
    - `QURAN`: `Juz {juz}: {surat} (Ayat {ayat})`
    - `HADITS`: `{nama_kitab} — No. {nomor_hadits}` (+ `{judul_materi}` bila ada)
    - `MATAN`: `{judul_materi}` (+ `{nama_kitab}` bila ada)
    - `DOA_DZIKIR` / `CUSTOM`: `{judul_materi}`
  - Indikator tambahan pada baris: badge jumlah kesalahan ayat bila `> 0` (dengan popover/tooltip detail di tampilan detail) dan ikon audio kecil bila `audio_count > 0`.

### 4.8 Pengaturan Kategori Multi-Konten (`KategoriSettingsPage`)
- Memperbarui `KategoriDialogs.tsx` (Tambah & Edit) untuk menyertakan:
  - **Jenis Konten (`jenis_konten`):** `Al-Quran` (`QURAN`), `Hadits` (`HADITS`), `Doa & Dzikir` (`DOA_DZIKIR`), `Matan` (`MATAN`), `Lainnya / Custom` (`CUSTOM`).
  - **Jenis Kategori (`jenis_kategori`):** `Ziyadah`, `Murajaah`, `Bacaan`, `Tasmi`, `Lainnya`.
  - Checkbox **Validasi Urutan (`perlu_validasi_urutan`)** hanya aktif saat `jenis_konten === "QURAN"` (otomatis di-uncheck & disabled untuk non-Quran).
- Pada dialog Edit, bila kategori sudah memiliki setoran aktif (`jumlah_setoran > 0`), field **Jenis Konten** dibuat *read-only* disertai keterangan singkat agar tidak merusak konsistensi data historis.
- Memperbarui `KategoriTable.tsx` agar menampilkan badge `jenis_konten` dan `jenis_kategori`, serta indikator jumlah setoran bila ada.

---

## 5. Kontrak API Backend & Arsitektur Data (`halaqahid-be`)

Tidak ada perubahan/migrasi skema Prisma. Seluruh fitur menggunakan model `Setoran`, `KategoriSetoranSekolah`, `SetoranKesalahanAyat`, `SetoranAudio`, `TargetSekolah`, `Absensi`, `QuranAyat`, dan `QuranSurah` yang sudah ada.

### 5.1 Endpoint Baru: `GET /api/setoran/workspace-context`
- **Auth & Permission:** `authMiddleware`, `permissionMiddleware([SETORAN_CREATE_ALL, SETORAN_CREATE_OWN])`.
- **Query Params:**
  - `tanggal` *(opsional, default hari ini sesuai timezone sekolah)*: format `YYYY-MM-DD`.
  - `id_sesi` *(opsional)*: integer.
  - `id_kategori` *(opsional)*: integer.
  - `id_halaqah` *(opsional)*: integer (hanya untuk user berizin `SETORAN_CREATE_ALL`; bila muhafiz mengirim halaqah di luar ampuannya, kembalikan `403`).
- **Isolasi Data:**
  - User `MUHAFIZ` / `SETORAN_CREATE_OWN` hanya menerima santri aktif dari halaqah yang diampunya (baik sebagai `id_muhafiz` utama maupun melalui relasi `halaqah_muhafiz` aktif).
  - User `ADMIN` / `KOORDINATOR_TAHFIZ` / `SETORAN_CREATE_ALL` menerima santri aktif sekolahnya (opsional difilter `id_halaqah`).
- **Strategi Query (Anti N+1 / Batch):**
  1. Ambil daftar santri aktif beserta `halaqah` (`id_halaqah, name_halaqah`) dan `target` (`id_target, nama_target, tipe, nilai_target, satuan, arah, id_kategori`).
  2. Batch query `absensi` untuk daftar `id_santri` pada rentang `startOfDay..endOfDay` (filter `id_sesi` jika dikirim).
  3. Batch query `setoran` hari ini (`deleted_at: null`, rentang `startOfDay..endOfDay`) untuk menghitung `sudah_setor_aktif` (cocok dengan `id_sesi` & `id_kategori` bila dikirim; bila ada beberapa baris hasil multi-juz split, `id_setoran_aktif` menunjuk baris terbaru berdasarkan `tanggal_setoran DESC, id_setoran DESC`, selaras dengan perilaku Smart Mode `findSetoranBySantriSesiAndDate`) dan `total_setoran_hari_ini` (lintas kategori).
  4. Bila `id_kategori` dikirim, ambil **setoran terakhir** per santri dalam kategori tersebut dengan satu query terindeks (`DISTINCT ON (id_santri)` via `prisma.$queryRaw` terparameterisasi atau query terurut dikelompokkan di memori).
  5. Untuk santri yang memiliki `target` bertipe `HARIAN`, `MINGGUAN`, atau `BULANAN`, hitung capaian periode aktif dalam query agregasi batch berdasarkan `target.satuan` (`BARIS` → sum `total_baris`, `HALAMAN` → sum `total_baris / 15`, `AYAT` → jumlah ayat rentang dari `quran_ayat`/selisih global, `JUZ` → estimasi atau count segmen/baris ÷ 300) dengan filter `id_kategori` jika `target.id_kategori` terisi.
  6. Sertakan flag `audio_storage_configured: boolean` (bernilai `true` hanya bila kredensial & endpoint S3/R2 lengkap di environment server) agar UI dapat menonaktifkan upload audio secara anggun saat storage belum dikonfigurasi.
- **Contoh Response `200 OK`:**
```json
{
  "success": true,
  "message": "Konteks ruang kerja setoran berhasil dimuat",
  "data": {
    "tanggal": "2026-12-29",
    "id_sesi": 3,
    "id_kategori": 1,
    "audio_storage_configured": true,
    "summary": {
      "total_santri": 15,
      "sudah_setor": 8,
      "belum_setor": 7
    },
    "items": [
      {
        "id_santri": 42,
        "nama_santri": "Ahmad Fauzan",
        "nomor_induk_santri": "20260042",
        "id_halaqah": 5,
        "nama_halaqah": "Halaqah Umar",
        "absensi_status": "HADIR",
        "sudah_setor_aktif": false,
        "id_setoran_aktif": null,
        "total_setoran_hari_ini": 1,
        "setoran_terakhir": {
          "id_setoran": 310,
          "tanggal_setoran": "2026-12-28",
          "juz": 29,
          "surat": "Al-Mulk",
          "ayat": "1-10",
          "start_surat_id": 67,
          "start_ayat": 1,
          "end_surat_id": 67,
          "end_ayat": 10,
          "end_page": 562,
          "nama_kitab": null,
          "nomor_hadits": null,
          "judul_materi": null
        },
        "target_progress": {
          "id_target": 2,
          "nama_target": "Reguler 1 Halaman",
          "tipe": "HARIAN",
          "nilai_target": 15,
          "satuan": "BARIS",
          "arah": "MAJU",
          "capaian": 0
        }
      }
    ]
  }
}
```

### 5.2 Perluasan `POST /api/setoran` & `PATCH /api/setoran/:id`

#### A. Field baru `kesalahan_ayat`
```ts
kesalahan_ayat?: Array<{
  id_ayat_global?: number;
  surat_id?: number;     // 1..114 (dipakai bila id_ayat_global tidak dikirim)
  nomor_ayat?: number;   // 1..jumlah ayat surah
  jenis_kesalahan: "LUPA" | "TAJWID" | "MAKHRAJ" | "HARAKAT" | "WAQAF";
  catatan?: string;      // maks 200 karakter
}>;
```
- **Validasi:**
  - Hanya diterima jika kategori memiliki `jenis_konten === "QURAN"`; selain itu tolak dengan `400 Bad Request` (atau abaikan bila array kosong).
  - Maksimal **100 item** per request.
  - `jenis_kesalahan` wajib salah satu dari enum `JenisKesalahan` (`LUPA`, `TAJWID`, `MAKHRAJ`, `HARAKAT`, `WAQAF`).
  - Setiap item wajib punya `id_ayat_global` valid (1..6236) **atau** pasangan `surat_id` + `nomor_ayat` yang di-resolve ke `id_ayat_global` melalui tabel `quran_ayat`.
  - `catatan` di-trim dan dibatasi maksimal 200 karakter.
- **Multi-Juz Split pada `POST /api/setoran`:**
  - Bila satu input Al-Quran dipecah menjadi beberapa segmen juz, setiap item `kesalahan_ayat` disimpan pada segmen juz yang rentang `[startGlobal, endGlobal]`-nya mencakup `id_ayat_global` tersebut; bila ayat berada di luar rentang (kasus tepi), simpan ke segmen pertama (`segIdx === 0`).
  - **Aturan `taqwim` saat multi-juz split** *(memperbaiki duplikasi eksisting yang menggandakan total kesalahan di Dashboard/PDF/Rapor)*:
    - Bila `kesalahan_ayat` ada dan total `data.taqwim` sama dengan `kesalahan_ayat.length` (tidak di-override manual), setiap segmen menyimpan `taqwim = jumlah kesalahan_ayat pada segmen tersebut`.
    - Bila `data.taqwim` di-override manual (berbeda dari `kesalahan_ayat.length` atau `kesalahan_ayat` kosong), nilai `data.taqwim` disimpan pada segmen pertama (`segIdx === 0`) dan segmen berikutnya menyimpan jumlah `kesalahan_ayat` miliknya sendiri (atau `0` bila kosong), sehingga penjumlahan lintas segmen tidak pernah menggembung.
- **Perilaku pada `PATCH /api/setoran/:id`:**
  - Tolak perubahan `id_kategori` ke kategori yang memiliki `jenis_konten` berbeda dari kategori lama dengan `400 Bad Request` (`"Tidak dapat mengubah jenis konten setoran yang sudah tercatat"`).
  - Bila `kesalahan_ayat !== undefined`: ganti secara atomik di dalam transaksi (`deleteMany({ where: { id_setoran } })` lalu `createMany`).
  - Bila `kesalahan_ayat === undefined`: jangan ubah data `kesalahan_ayat` yang sudah ada.

#### B. Field baru `audio_records` & `remove_audio_ids`
```ts
audio_records?: Array<{
  storage_key: string;
  mime_type: string;
  duration_sec?: number; // integer 0..3600
}>;
remove_audio_ids?: number[]; // khusus PATCH
```
- **Validasi keamanan:**
  - `storage_key` wajib diawali prefix exact `t-${tenantId}/s-${santri.id_sekolah}/audio-setoran/`, tidak boleh mengandung `..`, `\`, atau karakter kontrol.
  - `mime_type` wajib termasuk allowlist audio (`audio/webm`, `audio/mpeg`, `audio/mp3`, `audio/mp4`, `audio/m4a`, `audio/x-m4a`, `audio/ogg`, `audio/wav`, `audio/x-wav`, `audio/flac`).
  - `duration_sec` integer dalam rentang `0..3600` (default `0` bila tidak dikirim).
  - Total audio aktif pada satu setoran (yang sudah tersimpan − `remove_audio_ids` + `audio_records` baru) maksimal **3 item**.
  - `retention_until` otomatis diatur ke `now + 90 hari` (konstanta `AUDIO_RETENTION_DAYS = 90`).
  - `encrypted_at_rest` selalu diset `true` oleh server.
- **Multi-Juz Split pada `POST /api/setoran`:** lampiran audio ditautkan ke segmen pertama (`segIdx === 0`) agar tidak duplikat.
- **Pada `PATCH /api/setoran/:id`:** `remove_audio_ids` hanya boleh menghapus record `SetoranAudio` dengan `where: { id_setoran, id_audio: { in: remove_audio_ids } }` agar tidak pernah bisa menghapus audio milik setoran lain. *(Keputusan desain: penghapusan objek fisik di S3/R2 ditangani oleh kebijakan lifecycle/retensi storage, tidak memblokir transaksi PATCH.)*

### 5.3 Endpoint Baru: `GET /api/setoran/:id/audio/:audioId/url`
- **Auth & Permission:** `authMiddleware`, `permissionMiddleware([SETORAN_VIEW_ALL, SETORAN_VIEW_OWN])`.
- **Otorisasi:** panggil `ensureCanViewSetoranHistory(user, setoran.santri)` lalu pastikan record `SetoranAudio` memiliki `id_audio === audioId` dan `id_setoran === id` (serta `id_sekolah === setoran.santri.id_sekolah`).
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "URL pemutaran audio berhasil dibuat",
  "data": {
    "url": "https://...presigned...",
    "expiresInSeconds": 300,
    "mime_type": "audio/webm",
    "duration_sec": 42
  }
}
```
- **Error:** `404` bila setoran atau audio tidak ditemukan; `403` bila user tidak berhak mengakses riwayat santri tersebut.

### 5.4 Perluasan Response Read Eksisting
- **`GET /api/setoran/check`, `GET /api/setoran/:id`, `GET /api/setoran/santri/:id`:**
  - Sertakan `kategori.jenis_konten` dan `kategori.jenis_kategori`.
  - Sertakan `kesalahan_ayat` (beserta `ayat: { id_ayat_global, id_surat, nomor_ayat, surah: { nama_latin } }`).
  - Sertakan `audio_records` dengan **select terbatas** (`id_audio, mime_type, duration_sec, created_at`) — **jangan** pernah mengekspos `storage_key` mentah ke client.
- **`GET /api/setoran/all` (Laporan):**
  - Sertakan `kategori.jenis_konten` dan `kategori.jenis_kategori`.
  - Sertakan `_count: { select: { kesalahan_ayat: true, audio_records: true } }` agar payload tabel tetap ringan namun tetap dapat menampilkan badge kesalahan dan ikon audio.

### 5.5 Perluasan Pengaturan Kategori (`POST /api/sekolah/kategori` & `PATCH /api/sekolah/kategori/:id`)
- Menerima `jenis_konten?: "QURAN" | "HADITS" | "DOA_DZIKIR" | "MATAN" | "CUSTOM"` (default `"QURAN"` saat create).
- Melonggarkan batas kategori aktif dari **2** menjadi **maksimal 15 kategori aktif** per sekolah.
- Validasi aturan urutan:
  - `perlu_validasi_urutan = true` **hanya** diizinkan bila `jenis_konten === "QURAN"`.
  - Tetap maksimal **1 kategori aktif `QURAN`** yang memiliki `perlu_validasi_urutan = true` (mencegah konflik sequence Ziyadah).
  - Untuk kategori non-`QURAN`, paksa atau validasi `perlu_validasi_urutan = false`.
- Pada `PATCH /api/sekolah/kategori/:id`: tolak perubahan `jenis_konten` dengan `400 Bad Request` apabila kategori tersebut sudah memiliki setoran aktif (`deleted_at: null`).
- Pada `GET /api/sekolah/kategori`: sertakan `jenis_konten`, `jenis_kategori`, dan `_count: { select: { setoran: { where: { deleted_at: null } } } }` (atau `jumlah_setoran`) agar UI tahu kapan field `jenis_konten` harus dikunci *read-only*.

### 5.6 Penyelarasan Offline Sync (`sync.service.ts`)
- **Cakupan offline:** tetap **create-only** (`useCreateSetoran.ts`); edit setoran (`useUpdateSetoran.ts` / `EditSetoranSheet`) tetap online-only agar manajemen konflik `audio_records` dan `remove_audio_ids` tetap sederhana dan aman.
- **`GET /api/sync/bootstrap`:** sertakan `jenis_konten` dan `jenis_kategori` pada daftar `kategori`.
- **`POST /api/sync/batch` (`SETORAN_UPSERT`):**
  - Perluas validasi agar menerima kategori non-`QURAN` (`HADITS`, `DOA_DZIKIR`, `MATAN`, `CUSTOM`) dengan mengecek `jenis_konten` kategori terlebih dahulu (bukan lagi wajib nomor surat 1–114 untuk semua kategori).
  - Teruskan dan simpan `taqwim` (integer non-negatif, selaras dengan `setoran-crud.service.ts`), `nama_kitab`, `nomor_hadits`, `judul_materi`, serta `kesalahan_ayat` (tanpa audio). Validasi `kesalahan_ayat` menggunakan helper yang sama dengan `setoran-crud.service.ts`.
  - **Aturan resolusi konflik `OVERWRITE`:** ganti `start/end` (atau field non-Quran), `keterangan`, `taqwim`, dan replace atomik `kesalahan_ayat` (jika dikirim).
  - **Aturan resolusi konflik `MERGE`:** gabungkan `keterangan` lewat `mergeCatatan`; untuk `QURAN`, ambil posisi akhir terjauh dan gabungkan `kesalahan_ayat` secara *union* berdasarkan kunci unik `(id_ayat_global, jenis_kesalahan)`; untuk non-`QURAN`, isi field `nama_kitab`/`nomor_hadits`/`judul_materi` dari klien hanya bila nilai server kosong atau gabungkan catatan.

---

## 6. Keputusan Desain & Hal yang Diserahkan ke Implementer

### Keputusan Desain (oleh perancang)
1. **Makna `taqwim`:** tetap berarti **jumlah kesalahan** (`0` = lancar sempurna), konsisten dengan Dashboard, Progres Santri, dan PDF Laporan.
2. **Sinkronisasi `kesalahan_ayat` ↔ `taqwim`:** sinkron otomatis dengan *override guard* (`isTaqwimManualOverride`) agar muhafiz tidak kehilangan angka manual saat ingin mengisi cepat tanpa menandai per ayat.
3. **Batas kategori sekolah:** dinaikkan dari 2 menjadi **15 kategori aktif** per sekolah; hanya kategori `QURAN` yang boleh memakai `perlu_validasi_urutan = true` (maksimal 1 kategori aktif).
4. **Audio setoran:** maksimal **3 file** per setoran, ukuran unggah maks **20 MB**, masa retensi default **90 hari**, TTL pre-signed URL **5 menit**, dan bersifat **online-only**. Penghapusan dari DB dilakukan lewat `remove_audio_ids` saat simpan; pembersihan objek fisik di S3/R2 mengikuti kebijakan lifecycle bucket.
5. **Auto-advance antrean:** melewati santri berstatus `IZIN`, `SAKIT`, dan `ALFA`, tetapi tidak mengunci mereka dari pemilihan manual.
6. **Target progress di Kartu Konteks:** menghitung capaian periode aktif untuk `HARIAN`, `MINGGUAN`, dan `BULANAN`; untuk `SEMESTER` dan `GLOBAL` menampilkan label target saja agar endpoint tetap ringan.
7. **Tanpa migrasi database:** memaksimalkan seluruh tabel dan kolom Prisma yang sudah tersedia.
8. **Tab Ujian Tahfiz & route standalone:** tetap dipertahankan tanpa dirombak.
9. **Multi-juz split `taqwim` & target Smart Mode:** `taqwim` dibagi per segmen (tidak diduplikasi ke semua segmen) agar total Dashboard/PDF/Rapor akurat; Smart Mode & `workspace-context` menunjuk segmen terbaru (`tanggal_setoran DESC, id_setoran DESC`).
10. **Penguncian `jenis_konten` saat edit setoran:** `PATCH /api/setoran/:id` menolak perubahan ke kategori lintas `jenis_konten` (`400 Bad Request`), menjaga integritas `ProgressHafalanSantri`, `target_progress`, dan `kesalahan_ayat`.
11. **Jadwal sesi (`sesi.hari`):** mempertahankan *hard-block* eksisting (`400 Bad Request` di backend + tombol submit nonaktif di UI) untuk konsistensi jadwal halaqah.
12. **Graceful disable audio storage:** bila kredensial S3/R2 belum lengkap di environment server, `workspace-context` mengirim `audio_storage_configured: false` sehingga tombol rekam/unggah audio dinonaktifkan dengan aman tanpa error runtime. Daftar periksa deployment wajib mencakup CORS `PUT` dari origin aplikasi, enkripsi *at-rest*, dan aturan *lifecycle* retensi 90 hari pada bucket.
13. **Offline sync:** tetap *create-only* (edit tetap *online-only*), diperluas mendukung non-Quran, `kesalahan_ayat`, dan aturan `MERGE`/`OVERWRITE` eksplisit.

### Keputusan Pengguna
- **Akses rekaman/unggah/lampiran audio setoran:** **full akses** tanpa pengecekan `ConsentLog` `AUDIO_SETORAN` di alur Input Setoran maupun Tahfidz AI. Pengelolaan administratif persetujuan tetap tersedia secara terpisah di menu Privasi.

### Diserahkan ke Implementer (*Left to the Builder*)
- Pemecahan nama sub-komponen internal kecil, struktur folder sub-modul di `HalaqahId/src/features/setoran/`, dan utilitas pemetaan `manualTags` Tahfidz AI ke enum `JenisKesalahan`.
- Detail styling Tailwind selama mengikuti token warna, radius, bayangan datar, dan tipografi pada `HalaqahId/DESIGN.md`.
- Pengaturan `staleTime` / strategi invalidasi React Query setelah create/update/delete setoran agar antrean `workspace-context` dan laporan selalu mutakhir.
- Implementasi helper shared di backend untuk validasi `kesalahan_ayat` dan `audio_records` agar dipakai ulang oleh `setoran-crud.service.ts` dan `sync.service.ts` tanpa duplikasi.

---

## 7. Rencana Verifikasi & Kriteria Selesai

### Backend (`halaqahid-be`)
- Unit/integration test `POST/PATCH/GET /api/sekolah/kategori`: batas 15 kategori aktif, validasi `jenis_konten`, aturan `perlu_validasi_urutan` khusus `QURAN` (maks 1), dan penolakan ubah `jenis_konten` saat kategori sudah memiliki setoran aktif.
- Unit/integration test `GET /api/setoran/workspace-context`: otorisasi muhafiz (hanya halaqah ampuan, `403` untuk halaqah lain), filter `id_sesi`/`id_kategori`/`tanggal`, akurasi `absensi_status`, `setoran_terakhir`, `sudah_setor_aktif`, dan `target_progress`.
- Unit/integration test `POST/PATCH /api/setoran`: penyimpanan & replace atomik `kesalahan_ayat`, resolusi `surat_id + nomor_ayat` → `id_ayat_global`, pembagian segmen multi-juz (`kesalahan_ayat` ikut segmen ayatnya, `audio_records` hanya di segmen pertama), validasi prefix tenant/sekolah pada `storage_key`, batas maks 3 audio, dan keamanan `remove_audio_ids` agar tidak menghapus audio setoran lain.
- Unit/integration test `GET /api/setoran/:id/audio/:audioId/url`: cek otorisasi `ensureCanViewSetoranHistory`, `404` bila `audioId` bukan milik `id_setoran`, dan pastikan `storage_key` tidak bocor di endpoint read.
- Unit test `sync.service.ts`: bootstrap menyertakan `jenis_konten`/`jenis_kategori`; batch `SETORAN_UPSERT` meneruskan `taqwim`, field non-Quran, dan `kesalahan_ayat`.

### Frontend (`HalaqahId`)
- Unit/component test `SetoranFormCore`: adaptasi field & validasi Zod untuk semua `jenis_konten` (`QURAN`, `HADITS`, `DOA_DZIKIR`, `MATAN`, `CUSTOM`), sinkronisasi `kesalahan_ayat` ↔ `taqwim` termasuk `isTaqwimManualOverride` dan tombol `"Samakan dengan daftar"`, serta perilaku offline untuk audio.
- Unit test antrean santri & auto-advance: filter status, pencarian nama/NIS, melewati `IZIN`/`SAKIT`/`ALFA`, dan kondisi semua santri selesai.
- Unit test `"Lanjutkan dari terakhir"`: dalam satu surah, lintas surah maju (`MAJU`/`BEBAS`), lintas surah mundur (`MUNDUR`), dan `HADITS` increment angka.
- Unit test integrasi `TahfidzAiPanel` → `SetoranFormCore`: konversi `manualTags` → `kesalahan_ayat` dan penerusan `lastAudioBlob` tanpa merekam ulang.
- Verifikasi visual manual / E2E di **Desktop (`1440×900` dan `1280×720`)** serta **Mobile (`390×844`)** memastikan panel lipat/drawer nyaman, tidak ada overflow, dan tampilan selaras dengan `HalaqahId/DESIGN.md`.
- Pemeriksaan regresi pada `EditSetoranSheet` di Laporan, tampilan materi multi-konten di `SantriAccordion`/`LaporanTablePro`/`HistoryTable`, serta handoff URL dari `/tahfidzai`.
