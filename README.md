# HalaqahID Frontend (`HalaqahId`)

Frontend web aplikasi manajemen tahfidz multi-tenant berbasis **React 19**, **TypeScript**, **Vite**, **TanStack Query v5**, **Zustand**, **Tailwind CSS**, dan **shadcn/ui (Radix UI)**.

---

## Arsitektur Utama

- **Feature-Based Structure (`src/features/`)**: Modul domain terpisah untuk `auth`, `dashboard`, `halaqah`, `santri`, `setoran`, `absensi`, `akademik`, `program`, `rubrik`, `progress`, `izin`, `pengumuman`, `role`, `evaluasi`, `ekosistem`, `portal` (Portal Wali & Public Display), `tenant`, `onboarding`, `blog`, `tahfidz-ai`, dan `settings`.
- **Multi-Tenant & Keamanan Token (`src/lib/axiosClient.ts`, `src/store/useAuthStore.ts`)**:
  - Resolusi tenant melalui query param, subdomain (dengan guard domain platform seperti `.vercel.app`), atau default fallback via `src/utils/tenant.ts`, disertai header `X-Tenant-Slug`, `X-Sekolah-Id`, dan `X-Tenant-Id`.
  - Mendukung `withCredentials: true` dan `{ refresh_token }` body refresh untuk kompatibilitas penuh dengan backend `main` maupun `alfin`, serta deduplikasi `refreshUserInFlight` untuk mencegah race refresh.
- **Offline-First Queue (`src/lib/offline/mutationQueue.ts`, `syncEngine.ts`)**:
  - Antrean IndexedDB untuk mutasi setoran & absensi saat koneksi terganggu.
  - Mendukung status dari server (`APPLIED`, `DUPLICATE_IDEMPOTENT`, `CONFLICT_NEEDS_REVIEW`, `DISCARDED`, `REJECTED` beserta `error_reason`).

---

## Scripts (`npm`)

| Script | Kegunaan |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite (`http://localhost:5173`) |
| `npm run typecheck` | Validasi TypeScript strict (`tsc -b`) |
| `npm run lint` | Pemeriksaan ESLint pada seluruh proyek |
| `npm test` | Menjalankan unit test Vitest |
| `npm run build` | Typecheck (`tsc -b`) dan build bundle produksi Vite (`dist/`) |
| `npm run preview` | Menjalankan preview hasil build produksi |
| `npm run test:hygiene` | Pemeriksaan security hygiene (aktif penuh setelah backend `alfin` di-deploy) |
| `npm run test:e2e` | Menjalankan seluruh suite pengujian End-to-End Playwright |
| `npm run test:e2e:setup` | Menjalankan autentikasi awal multi-role Playwright |
| `npm run test:e2e:ui` | Membuka antarmuka interaktif Playwright Test UI |
