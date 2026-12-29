# Input Setoran Redesign (Ruang Kerja Halaqah Terpadu) Implementation Plan

> **For agentic workers:** Execute tasks in order using TDD where specified.

**Goal:** Redesign Input Setoran into a cohesive 3-zone Split Workspace (*Antrean Santri* + *Kartu Konteks & SetoranFormCore* + *Panel Mushaf / Tahfidz AI*), connect existing Prisma tables (`SetoranKesalahanAyat`, `SetoranAudio`, `TargetSekolah`, `Absensi`, multi-content `KategoriSetoranSekolah`), and unify Edit Setoran via `EditSetoranSheet` without any Prisma schema migration.

**Spec:** [`docs/superpowers/specs/2026-12-29-input-setoran-redesign-design.md`](../specs/2026-12-29-input-setoran-redesign-design.md)

## Global Constraints
- **Zero Prisma schema migration** — reuse existing models and columns.
- **Audio access policy:** User explicitly granted full access (*no* `AUDIO_SETORAN` `ConsentLog` gating). Security relies on authz (`ensureCanCreateSetoran` / `ensureCanViewSetoranHistory`), school/tenant `storage_key` prefix validation, and short-TTL (300s) pre-signed URLs.
- **Audio storage readiness:** Expose `audio_storage_configured: boolean` from `GET /api/setoran/workspace-context` so audio UI degrades gracefully when S3/R2 env vars are unset.
- **UI consistency:** Keep existing app layout shell, semantic Tailwind tokens (`bg-card`, `bg-muted`, `border-border`, `text-foreground`, `text-muted-foreground`, `bg-primary`), shadcn/ui primitives, `Term`, and `FeatureGate`, aligned with `HalaqahId/DESIGN.md`.
- **Offline sync:** Create-only (edit and audio are online-only). Text fields including `taqwim`, non-Quran fields, and `kesalahan_ayat` remain syncable.
- **Schedule enforcement:** Off-schedule `sesi.hari` stays hard-blocked (400 in BE, disabled submit in UI).
- **Edit category constraint:** Editing an existing setoran forbids switching across `jenis_konten`.
- **Non-goals:** Do not rewrite `DynamicExamForm` (Ujian Tahfiz tab); keep standalone `/tahfidzai` and `/setoran/mushaf` routes and URL handoff working.

## Review Focus
- Register `GET /api/setoran/workspace-context` **before** `GET /api/setoran/:id`.
- Never expose `SetoranAudio.storage_key` in list/detail API responses.
- Multi-juz `taqwim` must not duplicate the full mistake count onto every split segment.
- Maintain backward compatibility for 3-arg `buildPayload(values, mushafSelection, hasRubrik)`.
- Do not touch unrelated dirty files `halaqahid-be/src/shared/utils/email.ts` and `tests/unit/email.test.ts`.

## Tasks

### Task 1: Backend Multi-Konten Kategori Setoran
- `halaqahid-be/src/modules/sekolah/sekolah.repository.ts`: add active `_count.setoran` in `findAllKategori`; support `jenis_konten` in `createKategori` and `updateKategori`.
- `halaqahid-be/src/modules/sekolah/sekolah.service.ts`: add `VALID_JENIS_KONTEN`, `MAX_ACTIVE_KATEGORI = 15`, `resolveJenisKonten`; allow multiple non-sequenced categories; restrict `perlu_validasi_urutan = true` to `QURAN` (max 1 active); block changing `jenis_konten` when active setoran > 0.
- `halaqahid-be/src/modules/sekolah/sekolah.controller.ts`: forward `jenis_konten` if explicitly picked.
- Test: `halaqahid-be/tests/unit/kategori-multi-konten.test.ts`.

### Task 2: Backend `kesalahan_ayat`, `audio_records`, Multi-Juz `taqwim`, & Audio Playback URL
- Create `halaqahid-be/src/modules/setoran/services/setoran-extras.helper.ts`.
- Update `setoran.dto.ts`, `setoran.repository.ts`, `setoran-crud.service.ts`, `setoran.controller.ts`, `setoran.route.ts` (`GET /:id/audio/:audioId/url`).
- Test: `halaqahid-be/tests/unit/setoran-extras.test.ts` + verify `multi-juz-setoran.test.ts` & `setoran-nilai.test.ts`.

### Task 3: Backend `GET /api/setoran/workspace-context`
- Create `halaqahid-be/src/modules/setoran/services/setoran-workspace.service.ts`.
- Register `GET /workspace-context` **before** `GET /:id` in `setoran.route.ts` + handler in `setoran.controller.ts`.
- Test: `halaqahid-be/tests/unit/setoran-workspace.service.test.ts`.

### Task 4: Backend Offline Sync Alignment
- Update `halaqahid-be/src/modules/sync/sync.service.ts` for multi-content `jenis_konten`, non-negative integer `taqwim`, `kesalahan_ayat`, `OVERWRITE` / `MERGE` field preservation.
- Test: `halaqahid-be/tests/unit/sync-multi-konten.test.ts` + verify `sync.service.test.ts`.

### Task 5: Frontend Pengaturan Kategori Multi-Konten
- Update `sekolahService.ts`, `kategori.types.ts`, `useKategoriSettings.ts`, `KategoriDialogs.tsx`, `KategoriTable.tsx`, `KategoriSettingsPage.tsx`.

### Task 6: Frontend Types, Services, Helpers & `SetoranFormCore`
- Update `types/index.ts`, `setoranService.ts`, `setoran.schema.ts`, `usePayloadBuilder.ts`.
- Create `utils/formatSetoranMateri.ts`, `utils/workspaceHelpers.ts`, `NonQuranMateriFields.tsx`, `TaqwimMistakesSection.tsx`, `SetoranAudioField.tsx`, `SetoranFormCore.tsx`.
- Keep `SetoranForm.tsx` backward compatible.
- Tests: `workspace-helpers.test.ts` + extend `setoran-form-audit.test.ts`.

### Task 7: Frontend Split Workspace UI
- Extend `MushafViewer.tsx` (`interactionMode`, `mistakes`, `onAyahClickForMistake`).
- Create `useWorkspaceContext.ts` + invalidate `["setoran-workspace-context"]` in setoran mutations.
- Create `SantriQueuePanel.tsx`, `SantriContextCard.tsx`, `MushafPanel.tsx`, `TahfidzAiPanel.tsx`.
- Refactor `input-setoran-page.tsx` keeping existing header, tabs, FeatureGate, tour, and `/tahfidzai` URL handoff.

### Task 8: Frontend `EditSetoranSheet` & Multi-Konten Laporan/Riwayat
- Create `EditSetoranSheet.tsx`; delegate `EditSetoranModal.tsx` to it.
- Update `LaporanTablePro.tsx`, `SantriAccordion.tsx`, and `HistoryTable.tsx` with `formatSetoranMateri`, mistake count badge, and audio icon.

### Final Verification
- BE: `npm test && npm run build`
- FE: `npm test && npm run typecheck && npm run lint && npm run build`
