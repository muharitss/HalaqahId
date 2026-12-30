# Ujian Tahfidz Redesign (Ruang Kerja Ujian Terpadu) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengubah fitur ujian menjadi *Ruang Kerja Ujian Terpadu* (`/kepala-muhafidz/ujian`, `/muhafidz/ujian`) sekaligus menutup seluruh 17 temuan audit pada `halaqahid-be` dan `HalaqahId` tanpa mengubah kontrak rute/tab eksisting.

**Architecture:** Additive Prisma schema + 2-step non-destruktif SQL migration (`expand` lalu `partial unique index`), helper murni `ujian-helpers.ts` dengan paritas evaluator formula `u-` precedence 3 di FE/BE, endpoint antrean peserta/revisi/toggle/trash-restore/laporan ter-scope Muhafiz, serta UI modular `HalaqahId/src/features/ujian/` yang menggunakan ulang `MushafPanel` & `RubrikScoring` sesuai *"The Quiet Classroom"* (`DESIGN.md`).

**Tech Stack:** TypeScript, Express 5, Prisma 7, PostgreSQL, Vitest, Supertest, React 19, Vite, TanStack Query, Tailwind CSS, shadcn/ui, `@react-pdf/renderer`.

**Spec:** `HalaqahId/docs/superpowers/specs/2026-12-30-ujian-redesign-design.md`

## Global Constraints
- Jangan menyentuh file yang sudah termodifikasi sebelum tugas ini (`halaqahid-be/src/shared/utils/email.ts`, `tests/unit/email.test.ts`).
- Jangan menjalankan `git commit` atau `prisma migrate reset`.
- Pertahankan kompatibilitas `/kepala-muhafidz/settings/ujian`, tab *Ujian Tahfiz* di `InputSetoranPage`, dan legacy API `/api/ujian/sessions/*`.
- Patuhi `DESIGN.md`: `#5ea500` ≤ 10% layar, permukaan netral, border 1px, label *sentence-case*, tanpa *border-left* berwarna tebal atau *gradient text*.

## Review Focus
1. `submitExam` ganda (`UTAMA`/`SUSULAN`) pada jadwal+santri yang sama wajib `409 Conflict`, baik dari pengecekan aplikasi maupun constraint `uq_ujian_hasil_awal_per_jadwal_santri` (`P2002`).
2. `lockSnapshot` dengan santri `0` setoran tetap menyimpan baris `UjianSnapshotMateri` sehingga setoran *backdated* sesudahnya tidak mengubah kalkulasi.
3. Edit jadwal terkunci untuk mengubah `status` ke `SELESAI` atau `catatan` dengan tanggal kalender WIB yang sama tidak gagal meskipun jam UTC di DB bukan `00:00:00.000Z`.
4. `PUT /api/ujian/hasil/:id_hasil` menolak `400` pada jadwal `SELESAI` bagi `ujian:create` (mengizinkan `ujian:manage` bila belum ada Ijazah aktif) dan menolak `409` bila sudah terbit Ijazah atau sudah memiliki anak `REMEDIAL`.
5. `Rapor.data_snapshot.hasil_ujian.list` terdeduplikasi per jadwal sehingga panjangnya selalu sama dengan `total_ujian_diikuti` dan tidak menghitung jadwal `DRAFT`/`DIBATALKAN`.

---

### Task 1: Schema Prisma Aditif, Migrasi 2-Langkah & Rollback (BE)
- [ ] Perbarui `UjianKustom.prisma` (`target_halaqah_ids`, kolom target snapshot, `updated_by`/`alasan_revisi`/`revisi_ke`, relasi eksplisit `UjianHasilMuhafiz` & `UjianHasilRevisor`) dan `User.prisma`.
- [ ] Buat migrasi expand `20261230010000_ujian_redesign_expand/migration.sql`, migrasi rekonsiliasi + partial unique index `20261230020000_ujian_redesign_partial_unique/migration.sql`, dan rollback `prisma/rollback/20261230_revert_ujian_redesign.sql`.
- [ ] Jalankan `npx prisma validate && npx prisma generate`.

### Task 2: Pure Helpers & Paritas Evaluator Rumus (BE)
- [ ] Tolak kata kunci tercadang (`__proto__`, `constructor`, `prototype`) dan kurung kosong di `expression-evaluator.ts`.
- [ ] Buat `src/modules/ujian/utils/ujian-helpers.ts` (`DEFAULT_PREDIKAT_RULES`, `validateAturanKelulusan`, `resolvePredikat`, `validateInputSchemaAndFormulaVars`, `isValidJadwalStatusTransition`, `isSameSchoolCalendarDate`, `calculateMaterialRange`).
- [ ] Tambah unit test `tests/unit/ujian-helpers.test.ts` dan perluas `tests/unit/expression-evaluator.test.ts`.

### Task 3: Layanan Ujian, Notifikasi, Rapor, Portal & Pengujian (BE)
- [ ] Perbarui `dto/ujian.dto.ts`, buat `utils/ujian-notifications.ts`.
- [ ] Perbarui `services/ujian.service.ts`, `ujian.controller.ts`, dan `ujian.route.ts` (templat `RUBRIK`/kunci struktural/toggle/trash-restore, jadwal WIB/transisi/`target_halaqah_ids`/trash-restore, endpoint `/jadwal/:id_jadwal/peserta`, `lockSnapshot` 0-setoran, `submitExam` guard duplikasi/remedial linier/lintas surah/rubrik bersih, `PUT /hasil/:id_hasil`, `getExamHistoryForSantri`, `getExamReport` scoped + deduplikasi + `rubrik_comparison`).
- [ ] Perbaiki `rapor.repository.ts`, `rapor.service.ts`, dan `portal.repository.ts`.
- [ ] Perbarui mock di `tests/ujian-rubrik.test.ts` dan tambah `tests/ujian-redesign.test.ts`.

### Task 4: Paritas Evaluator, API Client, Navigasi & Pusat Ujian `/ujian` (FE)
- [ ] Selaraskan `evaluateFormula.ts` (`u-` precedence 3 + helper `resolvePredikat`, `validateFormulaVariables`, `buildFormulaContext`) dan perluas unit test.
- [ ] Perbarui tipe & method di `ujian-api.ts` (termasuk perbaikan adapter `id_nilai`, `formula_expression`, dan `range_metadata`).
- [ ] Tambah rute & sub-nav `Ujian Tahfidz` di `navigation.ts`, `kepala.tsx`, `muhafiz.tsx`.
- [ ] Bangun `HalaqahId/src/features/ujian/` (`PusatUjianPage`, `ExamWorkspaceCore`, `PesertaQueuePanel`, `ExamGradingCard`, `JadwalPesertaTab`, `LaporanUjianTab`) dan perbaiki `DynamicExamForm.tsx`.

### Task 5: Pengaturan Templat & Integrasi Lintas Modul (FE)
- [ ] Perbarui `useUjianSettings.ts`, `ExamTemplateTable.tsx`, `ExamTemplateForm.tsx`, `JadwalDialogs.tsx`, dan `UjianSettingsPage.tsx`.
- [ ] Integrasikan `ExamHistoryTable` di `progres-santri-page.tsx`, tabel rincian ujian di `RaporPage.tsx` & `RaporPdfTemplate.tsx`, badge percobaan & materi di `PortalUjianView.tsx`, pre-fill di `IjazahPage.tsx`, dan tab Ujian di `TrashPage.tsx`/`useTrashSection.ts`.

### Task 6: Sinkronisasi Dokumentasi & Verifikasi Akhir
- [ ] Sinkronkan `halaqahid-be/ARCHITECTURE.md`, `ujian.schemas.ts`, `ujian.docs.ts`, dan `DAFTAR_FITUR.md`.
- [ ] Jalankan validasi Prisma, build & test BE, serta typecheck, build, & test FE.
