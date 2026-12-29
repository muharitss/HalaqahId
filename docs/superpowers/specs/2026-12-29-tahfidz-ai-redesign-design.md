# Rancangan Sistem & UI/UX: Tahfidz AI HalaqahId

- **Tanggal:** 29 Desember 2026
- **Status:** Draft — Menunggu persetujuan pengguna
- **Cakupan:** Peningkatan fitur, arsitektur alur AI/pencocokan, integrasi Setoran/Mutasyabihat, dan perombakan UI/UX Desktop & Mobile (`HalaqahId/DESIGN.md` — *"The Quiet Classroom"*)
- **Referensi Desain UI/UX (FigCraft):** `/home/muharits/Documents/ArtCraft/Agents/FigCraft/HalaqahId-TahfidzAI-Redesign.figcraft`
- **Route Aplikasi:** `/muhafidz/tahfidzai` dan `/kepala-muhafidz/tahfidzai`

---

## 1. Ringkasan & Tujuan

Fitur **Tahfidz AI** saat ini sudah memiliki fondasi yang baik dan disukai pengguna: **mencari ayat Al-Qur'an langsung lewat suara**. Namun implementasi eksisting (`TahfidzAi.tsx` & `useTahfidzAi.ts`) masih terbatas:

- Hanya menebak **satu ayat** terdekat via `fuse.js` atas teks transkripsi tunggal.
- Daftar "Kemungkinan Lain" tidak interaktif (tidak bisa diklik untuk dibandingkan atau dipilih).
- Tidak terhubung ke verifikasi kata-per-kata maupun peringatan **ayat mutasyabihat** terkurasi yang sebenarnya sudah tersedia di backend (`GET /api/murajaah/mutasyabihat`).
- Tidak memiliki konteks santri, riwayat sesi, pemutar ulang audio, unggah rekaman, maupun koreksi transkrip manual.
- Handoff ke Input Setoran hanya membawa **satu ayat awal** (`?surahId=X&ayat=Y`), bukan rentang ayat penuh.
- Tampilan visual menggunakan bayangan tebal (`shadow-xl`/`shadow-2xl`), kotak putus-putus, dan tombol mikrofon bulat raksasa (`80×80px`) yang keluar dari karakter tenang HalaqahId (*"The Quiet Classroom"*).

**Tujuan perancangan ulang ini:**
1. **Mempertahankan pencarian ayat lewat suara (`Deteksi Suara`) sebagai pengalaman default tanpa hambatan** — muhafiz dapat langsung menekan `Mulai Dengarkan` tanpa wajib mengisi formulir santri atau target lebih dulu.
2. Meningkatkan kecerdasan sistem menjadi **deteksi multi-ayat berurutan**, **pencocokan kata-per-kata deterministik** terhadap korpus Al-Qur'an kanonik, **disambiguasi kandidat**, **fallback transkripsi otomatis**, dan **peringatan mutasyabihat terkurasi**.
3. Merombak UI/UX menjadi profesional, tenang, dan datar sesuai `HalaqahId/DESIGN.md`, dengan **mengganti tombol mikrofon bulat besar** menjadi **Bilah Kontrol Audio Kompak (56px)**.

---

## 2. Goals, Non-Goals, & Anti-Goals

### Goals
- Pencarian ayat lewat suara instan (*zero-friction default*) tetap menjadi alur utama.
- Deteksi **multi-ayat berurutan** (1–10 ayat, termasuk lintas batas surah) dengan skor kemiripan dan konteks ayat sebelum/sesudah.
- Analisis **kata-per-kata deterministik** terhadap teks mushaf resmi (`/quran/corpus`): menandai kata **tepat**, **keliru/tertukar**, dan **terlewat**.
- Integrasi langsung dengan database **ayat mutasyabihat terkurasi** (`/murajaah/mutasyabihat`) beserta catatan perbedaannya.
- Mode opsional **`Verifikasi Target`** untuk simakan terarah (santri + rentang surah/ayat + opsi sembunyikan teks mushaf).
- **Handoff rentang penuh** ke Input Setoran (surah & ayat mulai–selesai, santri opsional, ringkasan evaluasi).
- Kontrol audio profesional: *waveform* halus, timer, pemilih mikrofon, unggah file audio, putar ulang rekaman inline, dan mekanisme retry yang menjaga blob audio.
- Desain responsif yang konsisten untuk **Desktop (`1440×900`)** dan **Mobile (`390×844`)**.

### Non-Goals
- **Penilaian tajwid/makhraj akustik otomatis (ghunnah, idgham, panjang mad, dsb.):** Model STT umum tidak reliabel menilai hukum tajwid halus. Penandaan tajwid/makhraj tetap dilakukan secara manual oleh muhafiz melalui klik kata pada kanvas mushaf.
- **Portal mandiri santri / login santri khusus Tahfidz AI:** Fokus utama adalah perangkat kerja muhafiz dan kepala muhafiz di halaqah.
- **Menanamkan Tahfidz AI sebagai panel/drawer di dalam `InputSetoranPage`:** Halaman Input Setoran saat ini sudah padat (form dinamis, rubrik, mode pintar, mushaf toolbar).

### Anti-Goals
- **Tombol mikrofon bulat raksasa** atau *floating action button* mikrofon besar yang mendominasi layar.
- **Memaksa muhafiz memilih santri/target sebelum bisa merekam.**
- **Teks Al-Qur'an generatif/halusinasi AI:** Semua teks ayat yang ditampilkan wajib berasal dari korpus resmi `/api/quran/corpus` dan kurasi `/api/murajaah/mutasyabihat`. LLM hanya boleh membantu transkripsi audio dan memilih `bestIndex` kandidat.
- **Penggunaan warna hijau Tahfidz berlebihan (>10% area layar)**, bayangan berat (`shadow-xl`/`shadow-2xl` pada kondisi diam), atau kotak kosong bergaris putus-putus.

---

## 3. Pendekatan yang Dipertimbangkan & Keputusan

| Pendekatan | Deskripsi | Trade-off | Status |
|---|---|---|---|
| **Opsi A — Asisten Simakan Terpadu (Voice-First Default + Mode Target Opsional)** | Halaman Tahfidz AI khusus dengan dua mode dalam *segmented control*: default **`Deteksi Suara`** (mencari ayat lewat suara tanpa setup) dan opsional **`Verifikasi Target`**. Dilengkapi deteksi multi-ayat, word-diff deterministik, mutasyabihat, audio bar kompak 56px, dan handoff penuh ke Setoran. | Membutuhkan modul pencocokan/alignment tambahan dan perluasan query parameter di `useDraftManager.ts`, namun memaksimalkan fondasi backend yang sudah ada. | **Dipilih** |
| **Opsi B — Smart Finder+ saja** | Memperbaiki UI dan daftar kandidat saja tanpa mode target, tanpa word-level diff, dan tanpa konteks santri. | Paling ringan dibangun, tetapi muhafiz tetap tidak melihat kata mana yang salah/terlewat dan tetap mengisi santri/ayat selesai manual. | Ditolak |
| **Opsi C — Panel AI Tersemat di `InputSetoranPage`** | Menempatkan Tahfidz AI di dalam drawer/sidebar halaman Input Setoran. | Menghemat satu navigasi halaman, tetapi membuat halaman Setoran sesak di laptop/tablet/HP dan mengganggu fokus pencatatan. | Ditolak |

**Alasan pemilihan:** Opsi A menjaga keunggulan utama fitur yang sudah berjalan (cari ayat lewat suara secara instan), sekaligus memenuhi standar *best practice* verifikasi hafalan dan ergonomi kerja muhafiz.

---

## 4. Arsitektur Sistem & Spesifikasi Fitur

### 4.1 Dua Mode Kerja (*Header Segmented Control*)

1. **Mode Default — `Deteksi Suara` (*Voice Verse Finder+*)**
   - Tidak memerlukan pemilihan santri atau target apa pun; tombol `Mulai Dengarkan` langsung aktif begitu korpus Al-Qur'an termuat.
   - Cocok saat muhafiz ingin cepat mengetahui letak bacaan santri (1 ayat maupun 2–10 ayat berurutan), mengecek mutasyabihat, atau langsung melempar hasil ke form Setoran.
   - Tersedia *chip* **Santri (opsional)** bila muhafiz ingin mengaitkan hasil langsung saat handoff ke Input Setoran.

2. **Mode Opsional — `Verifikasi Target` (*Guided Simakan*)**
   - Menampilkan bilah konteks ramping di bawah header: **Santri**, **Surah** (rilis awal: satu surah per target; lintas surah tetap didukung di `Deteksi Suara` dan handoff Setoran), **Ayat Mulai – Selesai**, serta tombol **`Sembunyikan Teks`** (mengaburkan teks mushaf agar bisa dipakai menyimak hafalan tanpa terlihat, dengan opsi *hover/tap* untuk mengintip).
   - Mendukung isi cepat dari setoran terakhir santri menggunakan query ringan (`limit=1`, bukan memuat seluruh halaman riwayat) — default mengisi **rentang yang sama** untuk cek ulang/muraja'ah, disertai tombol cepat *"Lanjut ayat berikutnya"* bila ingin ziyadah.
   - Saat audio selesai direkam, algoritma penyelarasan kata langsung menguji transkrip terhadap ayat target yang dikunci (tidak melompat ke surah lain yang mirip), lalu tetap menandai bila terdeteksi **ayat mutasyabihat** dari ayat target tersebut.

---

### 4.2 Pipeline AI Hybrid & Pencocokan Al-Qur'an

Seluruh endpoint di bawah sudah tersedia di `halaqahid-be` (`AI_VERIFIKASI` feature flag + `aiLimiter`):

```text
Audio (Rekaman Mic / Unggah File, max 3,8 MB)
  │
  ├─► [Saat merekam] Web Speech API (ar-SA) ──► Live transcript sementara
  │                    (graceful fallback: jika tidak didukung, tampilkan waveform + timer)
  │
  └─► [Saat berhenti / unggah] Transkripsi Final (Backend)
        1. Primary : POST /api/setoran/verify-ai      (Groq Whisper whisper-large-v3, lang="ar")
        2. Fallback: POST /api/setoran/ai/transcribe  (Gemini audio base64) jika primary gagal 5xx/503/kosong
             │
             ▼
        Normalisasi Arab (normalizeArabic — konsisten dengan stripArabicDiacritics backend)
             │
             ├── Mode `Deteksi Suara`:
             │     Sliding-window / n-gram passage matcher di atas `/api/quran/corpus`
             │     (mendukung 1–10 ayat berurutan, termasuk lintas batas surah)
             │        │
             │        ├─► Jika skor kandidat teratas berdekatan (Δ < 0,08) atau frase pendek ambigu:
             │        │     POST /api/setoran/ai/match (Gemini memilih `bestIndex` dari maks. 20 kandidat)
             │        │
             │        └─► Hasilkan 1 Primary Passage + hingga 4 Alternative Candidates (interaktif)
             │
             └── Mode `Verifikasi Target`:
                   Kunci korpus referensi pada rentang ayat target pilihan muhafiz
             │
             ▼
        Deterministic Word-Level Alignment (Needleman-Wunsch / LCS di client)
          → Status per kata kanonik: `matched` | `substituted` (+ kata terbaca) | `omitted`
          → Ringkasan: `accuracyPercent`, `matchedCount`, `errorCount`, `omittedCount`
             │
             ▼
        Pencarian Mutasyabihat Terkurasi
          → GET /api/murajaah/mutasyabihat?q=... (mencocokkan teks & nama surah dari ayat terdeteksi/target)
          → Sumber selalu diberi label kurasi (`CURATED_OR_EXACT_MATCH`) + `catatanPerbedaan`
```

**Catatan Teknis Backend (Keputusan Desain Terverifikasi):**
- **Orkestrasi Fallback Transkripsi:** Frontend menjalankan fallback ke `POST /api/setoran/ai/transcribe` (mengonversi `audioBlob` ke data URI/base64; batas body `10mb` sudah tersedia di `app.ts`) **hanya** bila `POST /api/setoran/verify-ai` mengembalikan status `502`/`503`/`504` atau transkrip kosong. Service `setoranService.verifyAi` wajib mempertahankan status HTTP pada objek error yang dilempar.
- **Perilaku `AI_VERIFIKASI` & Rate Limit (`403`/`429`):** **Jangan** melakukan fallback ke `/ai/transcribe` saat menerima `403` (fitur belum aktif pada tenant) atau `429` (`aiLimiter` saat ini `15 req/menit` per pengguna). Pada `403`, tampilkan mode terdegradasi (rekaman AI nonaktif, pencarian/pencocokan teks manual tetap berjalan). Pada `429`, tampilkan peringatan jeda singkat tanpa menghapus blob audio. Penyesuaian angka `aiLimiter` diserahkan sebagai opsi backend bila penggunaan nyata memerlukan kuota lebih tinggi.
- **Batas Panjang Payload & Mutasyabihat:**
  - Batas audio frontend `MAX_AUDIO_BYTES = 3.8 * 1024 * 1024` (di bawah batas `4mb` server) dan durasi maksimal `180 detik` (`03:00`).
  - Saat memanggil `POST /api/setoran/ai/match`, `transcriptText` dan tiap `candidate.text` dipotong aman maksimal `2000` karakter sesuai validasi controller.
  - Untuk `GET /api/murajaah/mutasyabihat` pada rilis awal: kirim query **teks Arab kanonik per ayat** (dipotong aman ≤ `500` karakter, **tanpa** nama surah Latin agar tidak menarik seluruh pasangan di surah tersebut), lalu deduplikasi hasil di frontend. Perlu diketahui bahwa `CURATED_MUTASYABIHAT_DB` saat ini berisi **8 pasangan kurasi awal**; perluasan dataset, pencocokan langsung `(surahId, ayat)`, dan penyeragaman ejaan nama surah (`Al-Isra'`, `Asy-Syu'ara'`) dicatat sebagai peningkatan backend lanjutan.
- **Metadata Mushaf:** `/api/quran/corpus` **sudah** mengembalikan `juz` dan `page` per ayat, sehingga frontend tidak perlu memanggil `/quran/page/:pageNumber` tambahan untuk metadata kartu mushaf.

---

### 4.3 Normalisasi, Multi-Ayat Matching, & Penyelarasan Kata

- **Normalisasi Teks Arab (`normalizeArabic`):** Menyelaraskan aturan di `HalaqahId/src/features/tahfidz-ai/utils/normalize.ts` dengan `stripArabicDiacritics` di `setoran-ai.service.ts` (termasuk normalisasi `لٰئك` → `لئك`, dagger alif, alif wasla `ٱ`, harakat, tanda waqaf/anotasi Qurani, tatweel, `ى` → `ي`, dan `ة` → `ه`).
- **Indeks Multi-Ayat:**
  - Data `/api/quran/corpus` di-cache di memori (sekali per sesi) dan diubah menjadi urutan ayat datar (*flat array* 6.236 ayat dengan referensi `surahNumber`, `surahName`, `numberInSurah`, serta `juz` dan `page` yang sudah tersedia langsung dari response korpus).
  - Saat token transkrip lebih panjang dari rata-rata 1 ayat (atau melintasi batas ayat), bangun kandidat *sliding window* berurutan hingga **10 ayat** (lintas surah diperbolehkan).
  - Skor gabungan dihitung dari kemiripan token (*Jaccard / token recall & precision*) ditambah bobot urutan (*order bonus*), menghasilkan persentase keyakinan `0–100%` yang mudah dipahami muhafiz.
- **Word-Level Alignment (Deterministik):**
  - Membandingkan daftar token `normalized(transcript)` terhadap token kata kanonik dari passage ayat hasil deteksi/target menggunakan *Needleman-Wunsch* atau *LCS* (kompleksitas kecil karena umumnya ≤ 200 kata per sesi).
  - Setiap kata kanonik menghasilkan objek:
    ```ts
    type WordDiffStatus = "matched" | "substituted" | "omitted";
    interface AlignedWord {
      index: number;
      canonical: string;        // teks Uthmani asli dari korpus
      status: WordDiffStatus;
      spoken?: string;          // kata dari transkrip bila substituted
      ayahRef: { surahNumber: number; numberInSurah: number };
      manualTag?: "tajwid" | "makhraj" | "kurang_lancar" | "lupa";
    }
    ```
  - Kata tambahan di transkrip (misalnya ta'awudz/basmalah di awal bacaan) diabaikan dari penalti akurasi otomatis jika terdeteksi di awal segmen.

---

### 4.4 Fitur Alur Kerja Utama

1. **Bilah Kontrol Audio Kompak (Pengganti Tombol Mikrofon Besar)**
   - Tinggi tetap **`56px`** (card datar border `1px #e4e4e7`, radius `10px`), tanpa lingkaran mikrofon besar.
   - **State `Idle`:** Tombol primer `36px` (`Mulai Dengarkan`) · *waveform* tenang (20 bar tipis netral) · timer `00:00 / 03:00` · pemilih perangkat mikrofon (`enumerateDevices`) · tombol `Unggah` (`.webm`, `.mp3`, `.m4a`, `.wav`, `.ogg`, maks. 3,8 MB).
   - **State `Recording`:** Tombol `Alert Red` `36px` (`Hentikan`) · *live waveform* (`Web Audio API AnalyserNode`) · timer monospace `MM:SS / 03:00` + indikator titik merah lembut · nama mikrofon aktif.
   - **State `Processing`:** Indikator progres ramping non-destruktif (`Memproses audio...` → `Mencocokkan ayat...`), tombol rekaman terkunci sementara.
   - **State `Recorded`:** Tombol sekunder `Rekam Ulang` · pemutar audio inline (`▶ / ⏸` + `MM:SS` + *scrub bar* tipis) · `Unggah` · `Reset`.

2. **Kanvas Mushaf Interaktif**
   - Header metadata: `QS. NamaSurah : Mulai–Selesai`, `Juz X · Hal. Y`, badge persentase kecocokan (`94% Cocok`), serta toggle **`Sorot Kata` | `Mushaf Bersih`**.
   - Teks Arab RTL (`Scheherazade New` di aplikasi web; `Noto Naskh Arabic` di desain FigCraft) dengan spasi baris lega (`line-height: 1.9–2.1`) dan penanda nomor ayat bergaya mushaf.
   - Pewarnaan diff sangat tertahan:
     - `matched`: teks normal `#09090b` (tanpa highlight ramai agar nyaman dibaca).
     - `substituted`: latar lembut `#fef2f2`, border bawah tipis `#e7000b`, label kecil kata yang terbaca saat diklik/hover atau pada daftar temuan.
     - `omitted`: latar lembut `#fef3c7` dengan garis bawah putus-putus halus `#92400e`.
   - **Klik Kata untuk Tag Manual Muhafiz:** Popover ringan berisi 4 pilihan cepat (`Tajwid`, `Makhraj`, `Kurang Lancar`, `Lupa`) dan tombol hapus tag. Tag manual ikut terlampir ke ringkasan catatan Setoran.
   - **Konteks Sebelum/Sesudah:** Pratinjau redup 1 ayat sebelum dan 1 ayat sesudah untuk memastikan kesinambungan bacaan.
   - Tautan **`Buka Mushaf Penuh →`** menuju rute berawalan role (`${basePath}/setoran/mushaf`).

3. **Koreksi Transkrip Manual**
   - Panel *collapsible* `"Transkrip Suara"` di bawah teks mushaf menampilkan teks Arab mentah hasil Whisper/Gemini.
   - Tombol **`Edit & Cocokkan Ulang`** membuka textarea RTL agar muhafiz bisa membetulkan 1–2 kata yang salah dengar oleh AI (akibat bising kelas) dan langsung menjalankan ulang matcher + alignment + mutasyabihat **tanpa perlu merekam ulang**.

4. **Panel Analisis Samping (Desktop) / Tab Ringkas (Mobile)**
   - **Ringkasan Evaluasi:** 4 metrik ringkas dalam satu strip datar (`Akurasi %`, `Tepat`, `Keliru`, `Terlewat`), daftar singkat `Temuan Bacaan` (maks. 5 item terlihat dengan scroll/expand), CTA utama **`Gunakan ke Input Setoran →`**, dan tombol sekunder `Salin Rujukan`.
   - **Peringatan Mutasyabihat:** Muncul otomatis bila backend mengembalikan kecocokan dari `CURATED_OR_EXACT_MATCH`. Menampilkan nama surah:ayat pembanding, cuplikan teks Arab, dan `catatanPerbedaan`.
   - **Kandidat Ayat Lain (Interaktif):** Maks. 4 baris kandidat alternatif yang **dapat diklik**. Mengklik kandidat langsung menukarnya ke Kanvas Mushaf serta menghitung ulang penyelarasan kata dan mutasyabihat.
   - **Riwayat Sesi Hari Ini (In-Memory):** Menyimpan hingga **10 hasil simakan terakhir** dalam sesi browser aktif (waktu, rentang surah:ayat, akurasi %, tombol putar audio ulang & muat kembali ke kanvas). Tidak disimpan permanen ke server untuk menjaga privasi dan kesederhanaan.

5. **Handoff Rentang Penuh ke Input Setoran**
   - Perluas `useDraftManager.ts` (yang saat ini hanya membaca `?surahId=&ayat=`) agar mendukung parameter:
     ```text
     ?surahId=67&ayatMulai=1&surahAkhirId=67&ayatSelesai=5&santriId=12&catatan=...
     ```
   - Tetap kompatibel mundur dengan `?surahId=X&ayat=Y`.
   - Otomatis mengisi `surat_mulai`, `ayat_mulai`, `surat_selesai`, `ayat_selesai`, menghitung `juz`, mengisi `id_santri` (jika dipilih), dan menyisipkan ringkasan evaluasi singkat ke `keterangan` (mis. `"Tahfidz AI: 94% tepat (1 keliru, 1 terlewat); Catatan: tajwid mad pada ayat 2"`).
   - **Prioritas Handoff atas Draft Lama & Smart Mode:** Parameter URL dari Tahfidz AI **selalu diprioritaskan** dibanding `mushaf_selection_pending` atau draft `sessionStorage` lama (bersihkan key lama saat handoff AI diterima). Pada `SetoranForm.tsx`, bila `smartMode` menemukan setoran eksisting untuk santri + sesi hari ini, jangan menimpa diam-diam rentang/catatan dari AI — tampilkan pemberitahuan inline agar muhafiz memilih tetap memakai hasil AI atau memuat data setoran sebelumnya.
   - Validasi batas: `surahId` & `surahAkhirId` ∈ `[1..114]`, `ayatMulai` & `ayatSelesai` ≥ `1`, panjang `catatan` dibatasi (mis. ≤ 300 karakter).

---

### 4.5 Edge Cases & Ketahanan Sistem

| Kasus | Perilaku yang Diharapkan |
|---|---|
| **Izin mikrofon ditolak** | Tampilkan pesan spesifik dengan panduan singkat mengizinkan mikrofon di browser; tetap aktifkan tombol `Unggah Audio` dan input teks manual. |
| **Browser tidak mendukung `MediaRecorder` / `Web Speech API`** | Jika hanya `Web Speech API` yang tidak ada, perekaman tetap berjalan dengan *waveform* + timer. Jika `MediaRecorder` tidak ada, arahkan ke `Unggah Audio` / teks manual. |
| **Rekaman terlalu pendek (<2 KB / <1,5 detik) atau hening** | Tampilkan peringatan inline yang tenang tanpa merusak tampilan mushaf sebelumnya. |
| **File unggahan > 3,8 MB atau format tidak didukung** | Tolak sebelum upload dengan pesan jelas (batas maks. 3,8 MB; format WebM/MP3/M4A/WAV/OGG). |
| **AI timeout / 502 / 503** | **Pertahankan blob audio di memori.** Tampilkan *callout* error inline dengan tombol **`Coba Proses Ulang`** (mengirim ulang blob tanpa perlu rekam ulang) dan **`Edit Transkrip Manual`**. |
| **Ayat tidak ditemukan** | Tampilkan state kosong yang ramah + buka otomatis kotak edit transkrip manual agar muhafiz dapat memperbaiki lafal atau mencari kata kunci surah. |
| **Koneksi offline** | Tampilkan banner status offline; pencocokan teks manual atas korpus yang sudah ter-cache tetap berfungsi. |
| **Pembersihan resource (Unmount / Reset)** | Hentikan `MediaStream` tracks, `SpeechRecognition`, timer, `AudioContext`, serta panggil `URL.revokeObjectURL` untuk semua blob URL yang tidak lagi dipakai. |

---

## 5. Spesifikasi UI/UX (*"The Quiet Classroom"*)

Mengikuti penuh `HalaqahId/DESIGN.md`:

### 5.1 Token Warna, Tipografi, & Elevasi
- **Permukaan:** White `#ffffff` (kanvas & kartu), Snow `#fafafa` (sidebar), Cloud `#f4f4f5` (tombol sekunder, segmented track, hover lembut).
- **Border:** Whisper `#e4e4e7` (`1px solid`).
- **Teks:** Ink Navy `#09090b` (utama), Slate `#71717b` (sekunder/meta).
- **Aksen Brand (≤10% layar):** Tahfidz Green `#5ea500`, Spring Meadow `#e2f6d4` (nav aktif & tint akurasi baik), Deep Moss `#336400` (teks di atas Spring Meadow).
- **Semantik Diff & Alert:**
  - Keliru / Recording Stop: Alert Red `#e7000b`, Soft BG `#fef2f2`, Text `#991b1b`.
  - Terlewat / Mutasyabihat: Soft Amber BG `#fef3c7`, Border `#fde68a`, Text `#92400e`.
- **Tipografi:**
  - UI Sans: `system-ui` / `Plus Jakarta Sans` (aplikasi web) · `Adwaita Sans` (file FigCraft, terpasang native).
  - Teks Al-Qur'an (RTL): `Scheherazade New` (aplikasi web) · `Noto Naskh Arabic` (file FigCraft, terpasang native).
- **Radius:** Kartu `10px`, Kontrol/Button/Input `8px`, Badge/Pill `999px`.
- **Elevasi:** Datar secara default; bayangan maksimum *whisper* (`0 1px 2px rgba(0,0,0,0.05)`).

### 5.2 Tata Letak Desktop (`1440×900`)
- Berada di dalam *App Shell* HalaqahId (Sidebar kiri `240px` Snow `#fafafa` + Top Header `64px` putih border bawah `#e4e4e7`).
- Konten utama terbagi dalam **grid 2 kolom**:
  - **Kolom Kiri (~65%):** Kanvas Mushaf Card + panel *collapsible* Transkrip Suara + **Bilah Kontrol Audio Kompak (`56px`)**.
  - **Kolom Kanan (~35%):** Kartu Ringkasan Evaluasi + CTA `Gunakan ke Input Setoran →`, Kartu Peringatan Mutasyabihat, Kartu Kandidat Ayat Lain, dan Riwayat Sesi (saat merekam/idle).

### 5.3 Tata Letak Mobile (`390×844`)
- Top Header ringkas (`56px`) → Mode Segmented Control penuh → Kanvas Mushaf Card (`22px` RTL) → Sub-tab (`Ringkasan` | `Mutasyabihat` | `Kandidat`) → CTA penuh `Gunakan ke Input Setoran →`.
- **Bilah Kontrol Audio Kompak (`56px`)** menempel (*sticky*) tepat di atas **Mobile Dock (`60px`, 4 item)** — tanpa tombol mikrofon mengambang besar.

### 5.4 Inventaris Halaman & State di FigCraft
File desain: `/home/muharits/Documents/ArtCraft/Agents/FigCraft/HalaqahId-TahfidzAI-Redesign.figcraft`
1. **Page 1 — `Design System & Components`:** Token warna, skala tipografi UI + Arab, komponen tombol, segmented control, token kata (`Matched`, `Substituted`, `Omitted`), 3 state Audio Control Bar (`Idle`, `Recording`, `Recorded`), kartu Mutasyabihat, baris Kandidat Ayat.
2. **Page 2 — `Desktop Workspace (1440×900)`:**
   - `01 — Desktop / Deteksi Suara (Hasil & Evaluasi)`
   - `02 — Desktop / Sedang Mendengarkan (Recording)`
   - `03 — Desktop / Mode Verifikasi Target (Guided Simakan)`
   - `04 — Desktop / State Siap (Idle) & Error`
3. **Page 3 — `Mobile Views (390×844)`:**
   - `01 — Mobile / Hasil Deteksi`
   - `02 — Mobile / Sedang Mendengarkan`
   - `03 — Mobile / State Siap (Idle)`

---

## 6. Diserahkan ke Implementer (*Left to the Builder*)

Detail berikut sengaja diserahkan kepada implementer saat menyusun rencana teknis (`writing-plans`):
- Pemecahan berkas komponen React di dalam `src/features/tahfidz-ai/` (mis. pemisahan matcher, aligner, audio bar, mushaf diff canvas, panel mutasyabihat, riwayat sesi).
- Detail parameter bobot *scoring* sliding-window matcher serta ambang pemanggilan disambiguasi Gemini (`Δ < 0,08` sebagai titik awal kalibrasi).
- Detail durasi mikro-transisi & *reduced-motion* sesuai WCAG 2.1 AA.
- Struktur unit test untuk normalisasi Arab, multi-ayat matcher, alignment kata-per-kata, dan parsing query parameter `useDraftManager`.
- Apakah fallback Groq → Gemini dijalankan di frontend (rekomendasi awal) atau diorkestrasi satu endpoint di backend.
