import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { GraduationCap, Calendar, BarChart3, Settings2, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";
import { ExamWorkspaceCore } from "../components/ExamWorkspaceCore";
import { JadwalPesertaTab } from "../components/JadwalPesertaTab";
import { LaporanUjianTab } from "../components/LaporanUjianTab";

export default function PusatUjianPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isKepala = Boolean(user?.role && isKepalaRole(user.role));
  const roleBasePath = isKepala ? "/kepala-muhafidz" : "/muhafidz";
  const canManage = isKepala;
  const canViewAllHalaqah = isKepala;

  const activeTab = useMemo(() => {
    const t = searchParams.get("tab");
    if (t === "jadwal" || t === "laporan" || t === "ruang-uji") return t;
    return "ruang-uji";
  }, [searchParams]);

  const initialJadwalId = Number(searchParams.get("id_jadwal")) || null;
  const initialSantriId = Number(searchParams.get("id_santri")) || null;
  const rawMode = searchParams.get("mode");
  const initialMode: "normal" | "remedial" | "revisi" =
    rawMode === "remedial" || rawMode === "revisi" ? rawMode : "normal";

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            Pusat Ujian Tahfidz
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Ruang kerja terpadu untuk pelaksanaan ujian, manajemen jadwal, remedial, dan laporan rubrik.
          </p>
        </div>

        {canManage && (
          <Button asChild variant="outline" size="sm" className="h-8.5 text-xs gap-1.5 self-start sm:self-auto">
            <Link to="/kepala-muhafidz/settings/ujian">
              <Settings2 className="h-3.5 w-3.5" />
              Pengaturan templat →
            </Link>
          </Button>
        )}
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(val) =>
          updateParams({
            tab: val,
            ...(val !== "ruang-uji" ? { mode: null } : {}),
          })
        }
        className="w-full space-y-4"
      >
        <TabsList className="h-10 p-1 bg-muted/50">
          <TabsTrigger value="ruang-uji" className="text-xs gap-1.5">
            <ClipboardList className="h-3.5 w-3.5" /> Ruang Uji
          </TabsTrigger>
          <TabsTrigger value="jadwal" className="text-xs gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Jadwal &amp; Peserta
          </TabsTrigger>
          <TabsTrigger value="laporan" className="text-xs gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Laporan &amp; Analisis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="ruang-uji" className="mt-0 focus-visible:outline-none">
          <ExamWorkspaceCore
            initialJadwalId={initialJadwalId}
            initialSantriId={initialSantriId}
            initialMode={initialMode}
            canManage={canManage}
            roleBasePath={roleBasePath}
            onScheduleChange={(id) =>
              updateParams({ id_jadwal: String(id), id_santri: null, mode: null })
            }
          />
        </TabsContent>

        <TabsContent value="jadwal" className="mt-0 focus-visible:outline-none">
          <JadwalPesertaTab
            canManage={canManage}
            onOpenWorkspace={(idJadwal) =>
              updateParams({
                tab: "ruang-uji",
                id_jadwal: String(idJadwal),
                id_santri: null,
                mode: null,
              })
            }
          />
        </TabsContent>

        <TabsContent value="laporan" className="mt-0 focus-visible:outline-none">
          <LaporanUjianTab
            canViewAllHalaqah={canViewAllHalaqah}
            canManage={canManage}
            onActionOpenWorkspace={({ idJadwal, idSantri, mode }) =>
              updateParams({
                tab: "ruang-uji",
                id_jadwal: String(idJadwal),
                id_santri: String(idSantri),
                mode,
              })
            }
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
