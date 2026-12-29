import React, { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isPlatformSuperadminUser } from "@/routes/guards";
import {
  findActiveNavMatch,
  getNavigationGroups,
  getRoleBasePath,
  getSettingsPath,
  isSettingsRouteActive,
  normalizePathname,
} from "@/config/navigation";
import { useTerminology } from "@/hooks/useTerminology";
import { Term } from "@/components/ui/Term";
import { cn } from "@/lib/utils";

export interface BreadcrumbCrumb {
  label: React.ReactNode;
  href?: string;
}

export interface AppBreadcrumbProps {
  items?: BreadcrumbCrumb[];
  className?: string;
}

export function AppBreadcrumb({ items, className }: AppBreadcrumbProps) {
  const location = useLocation();
  const { user } = useAuth();

  const labelSantri = useTerminology("SANTRI");
  const labelHalaqah = useTerminology("HALAQAH");
  const labelMuhafiz = useTerminology("MUHAFIZ");
  const labelSekolah = useTerminology("SEKOLAH");

  const homePath = getRoleBasePath(user?.role);
  const settingsPath = getSettingsPath(user?.role);
  const isPlatformSuperadmin = isPlatformSuperadminUser(user);

  const navGroups = useMemo(
    () => getNavigationGroups(user?.role, { isPlatformSuperadmin }),
    [user?.role, isPlatformSuperadmin]
  );

  // Kamus label segmen URL ke Bahasa Indonesia (termasuk terminologi dinamis)
  const segmentLabels: Record<string, React.ReactNode> = {
    // Root roles
    superadmin: "Beranda",
    "kepala-muhafidz": "Beranda",
    muhafidz: "Beranda",

    // Sub-halaman
    settings: "Pengaturan",
    platform: "Konfigurasi Platform",
    subscription: "Langganan & Kuota",
    developer: "Portal Developer",
    privacy: "Privasi & UU PDP",
    info: "Informasi & SOP",
    trash: "Tempat Sampah",
    kategori: "Kategori Setoran",
    target: `Target Setoran ${labelSantri}`,
    ujian: "Pengaturan Ujian",
    "form-setoran": "Form Setoran",
    terminology: "Terminologi Lembaga",
    rubrik: "Rubrik Penilaian",
    roles: "Kelola Role",
    users: "Kelola Pengguna",
    sekolah: `Kelola ${labelSekolah}`,
    "profil-sekolah": `Profil ${labelSekolah}`,
    profil: "Profil Pengguna",
    tenants: "Kelola Tenant",
    brand: "Branding",
    "audit-logs": "Audit Logs",
    blog: "Kelola Blog",
    muhafiz: `Kelola ${labelMuhafiz}`,
    halaqah: `Kelola ${labelHalaqah}`,
    sesi: "Kelola Sesi",
    absensi: "Absensi",
    izin: `Izin ${labelSantri}`,
    setoran: "Setoran",
    mushaf: "Mushaf Al-Qur'an",
    laporan: "Laporan Setoran",
    progress: "Progress Hafalan",
    "progress-hafalan": "Peta Hafalan",
    progres: `Progres ${labelSantri}`,
    leaderboard: "Leaderboard",
    tahfidzai: "Tahfidz AI",
    murajaah: "Murajaah & Mutasyabihat",
    rapor: `Rapor ${labelSantri}`,
    ijazah: "Ijazah Tahfidz",
    sanad: "Silsilah Sanad",
    events: "Event Tahfidz",
    dokumen: "Dokumen Lembaga",
    approvals: "Pusat Persetujuan",
    akademik: "Kalender Akademik",
    "hari-libur": "Hari Libur",
    program: "Program Tahfidz",
    pengumuman: "Pengumuman",
    santri: `Kelola ${labelSantri}`,
  };

  if (items && items.length > 0) {
    return (
      <Breadcrumb className={className}>
        <BreadcrumbList>
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <React.Fragment key={index}>
                <BreadcrumbItem>
                  {isLast || !item.href ? (
                    <BreadcrumbPage>{item.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link to={item.href}>{item.label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator />}
              </React.Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    );
  }

  const pathname = normalizePathname(location.pathname);
  if (
    pathname === homePath ||
    pathname === "/dashboard" ||
    pathname === "" ||
    pathname === "/"
  ) {
    return null;
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  const rootRolePrefix = segments[0];
  const isDashboardRoute = ["superadmin", "kepala-muhafidz", "muhafidz"].includes(
    rootRolePrefix
  );

  const crumbs: BreadcrumbCrumb[] = [];

  if (isDashboardRoute) {
    crumbs.push({
      label: (
        <span className="flex items-center gap-1.5">
          <Home className="h-3.5 w-3.5" />
          <span>Beranda</span>
        </span>
      ),
      href: `/${rootRolePrefix}`,
    });

    const activeMatch = findActiveNavMatch(navGroups, pathname);
    const isNonDefaultSibling =
      activeMatch?.subItem &&
      activeMatch.showSubNav &&
      normalizePathname(activeMatch.subItem.path) !==
        normalizePathname(activeMatch.item.path) &&
      normalizePathname(activeMatch.subItem.path) === pathname;

    if (isNonDefaultSibling && activeMatch.subItem) {
      crumbs.push({
        label: activeMatch.item.termCode ? (
          <>
            {activeMatch.item.termPrefix || ""}
            <Term code={activeMatch.item.termCode} />
          </>
        ) : (
          activeMatch.item.label
        ),
        href: activeMatch.item.path,
      });
      crumbs.push({
        label: activeMatch.subItem.termCode ? (
          <>
            {activeMatch.subItem.termPrefix || ""}
            <Term code={activeMatch.subItem.termCode} />
          </>
        ) : (
          activeMatch.subItem.label
        ),
      });
    } else {
      const injectSettingsParent =
        segments.length >= 2 &&
        segments[1] !== "settings" &&
        isSettingsRouteActive(user?.role, pathname);

      if (injectSettingsParent) {
        crumbs.push({
          label: "Pengaturan",
          href: settingsPath,
        });
      }

      let cumulativePath = `/${rootRolePrefix}`;
      for (let i = 1; i < segments.length; i++) {
        const seg = segments[i];
        cumulativePath += `/${seg}`;
        const isLast = i === segments.length - 1;

        let label: React.ReactNode = segmentLabels[seg];
        if (!label) {
          if (/^\d+$/.test(seg)) {
            label = `Detail #${seg}`;
          } else {
            label = seg
              .replace(/-/g, " ")
              .replace(/\b\w/g, (char) => char.toUpperCase());
          }
        }

        crumbs.push({
          label,
          href: isLast ? undefined : cumulativePath,
        });
      }
    }
  } else {
    let cumulativePath = "";
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      cumulativePath += `/${seg}`;
      const isLast = i === segments.length - 1;

      const label: React.ReactNode = segmentLabels[seg] || seg;
      crumbs.push({
        label,
        href: isLast ? undefined : cumulativePath,
      });
    }
  }

  return (
    <Breadcrumb className={cn("print:hidden", className)}>
      <BreadcrumbList>
        {crumbs.map((crumb, idx) => {
          const isLast = idx === crumbs.length - 1;
          return (
            <React.Fragment key={idx}>
              <BreadcrumbItem>
                {isLast || !crumb.href ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
