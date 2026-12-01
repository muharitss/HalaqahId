# HalaqahID Frontend (`HalaqahId`)

Frontend web aplikasi manajemen tahfidz multi-tenant berbasis **React 19**, **TypeScript**, **Vite**, **TanStack Query v5**, **Zustand**, **Tailwind CSS**, dan **shadcn/ui (Radix UI)**.

---

## Arsitektur Utama

- **Feature-Based Structure (`src/features/`)**: Modul domain terpisah untuk `auth`, `dashboard`, `halaqah`, `santri`, `setoran`, `absensi`, `akademik`, `evaluasi`, `ekosistem`, `portal` (Portal Wali & Public Display), `tenant`, `blog`, dan `settings`.
- **Multi-Tenant & Keamanan Token (`src/lib/axiosClient.ts`, `src/store/useAuthStore.ts`)**:
  - Access token JWT hanya disimpan di memori JavaScript; sesi refresh dikelola via HttpOnly cookie (`/api/halaqah/auth/refresh`) dengan deduplikasi `refreshUserInFlight`.
  - Resolusi tenant melalui subdomain atau header `X-Tenant-Slug` (`localStorage.tenant_slug`), termasuk sinkronisasi otomatis saat impersonasi lintas tenant oleh Platform Superadmin.
- **Offline-First Queue (`src/lib/offline/mutationQueue.ts`, `syncEngine.ts`)**:
  - Antrean IndexedDB untuk mutasi setoran & absensi saat koneksi terganggu.
  - Mendukung status jujur dari server (`APPLIED`, `DUPLICATE_IDEMPOTENT`, `CONFLICT_NEEDS_REVIEW`, `DISCARDED`, `REJECTED` beserta `error_reason`).

---

## Scripts (`pnpm`)

| Script | Kegunaan |
| :--- | :--- |
| `pnpm dev` | Menjalankan server pengembangan Vite (`http://localhost:5173`) |
| `pnpm typecheck` | Validasi TypeScript strict (`tsc -b`) |
| `pnpm lint` | Pemeriksaan ESLint pada seluruh proyek |
| `pnpm build` | Typecheck (`tsc -b`) dan build bundle produksi Vite (`dist/`) |
| `pnpm preview` | Menjalankan preview hasil build produksi |
| `pnpm test` / `pnpm test:e2e` | Menjalankan seluruh suite pengujian End-to-End Playwright |
| `pnpm test:e2e:setup` | Menjalankan autentikasi awal multi-role Playwright |
| `pnpm test:e2e:ui` | Membuka antarmuka interaktif Playwright Test UI |
