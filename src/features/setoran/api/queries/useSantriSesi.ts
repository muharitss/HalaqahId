import { useQuery } from "@tanstack/react-query";
import { setoranService } from "../services/setoranService";
import { sesiService } from "@/features/halaqah/api/sesiService";
import { useAuth } from "@/features/auth/components/auth-provider";
import { toast } from "sonner";
import { getErrorMessage } from "@/utils/error";

export function useSantriSesi(halaqahId?: number) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["santri-sesi", user?.id_user, halaqahId],
    queryFn: async () => {
      try {
        const [resSantri, resSesi] = await Promise.all([
          setoranService.getSantriList(),
          sesiService.getSesiHalaqah(),
        ]);
        const rawSantri = (resSantri.data || []).filter(
          (s) => (s.status ?? "AKTIF") === "AKTIF"
        );
        const rawSesi = resSesi.data || [];

        const santriList = halaqahId
          ? rawSantri.filter((s) => s.id_halaqah === halaqahId)
          : rawSantri;

        const sesiList = halaqahId
          ? rawSesi.filter(
              (sesi) =>
                !sesi.halaqahs ||
                sesi.halaqahs.length === 0 ||
                sesi.halaqahs.some((h) => h.id_halaqah === halaqahId)
            )
          : rawSesi;

        return {
          santriList,
          sesiList,
        };
      } catch (err: unknown) {
        console.error("Gagal mengambil daftar santri dan sesi:", err);
        toast.error(
          getErrorMessage(err, "Gagal memuat daftar santri dan sesi")
        );
        throw err;
      }
    },
    enabled: !!user?.id_user,
  });
}