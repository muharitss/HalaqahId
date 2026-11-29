import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, ChevronDown, Check } from "lucide-react";
import { toast } from "sonner";
import { platformService } from "@/features/ekosistem/api/platformService";
import { useAuth } from "@/features/auth/components/auth-provider";
import { setInMemoryAccessToken } from "@/lib/axiosClient";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function SchoolSwitcher() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: userSchools = [] } = useQuery({
    queryKey: ["user-schools-self", user?.id_user],
    queryFn: () => platformService.getUserSchools(user!.id_user),
    enabled: Boolean(user?.id_user),
  });

  const switchMutation = useMutation({
    mutationFn: (idSekolah: number) =>
      platformService.switchUserSchool(user!.id_user, idSekolah),
    onSuccess: async (res) => {
      if (res.token) {
        setInMemoryAccessToken(res.token);
      }
      await useAuthStore.getState().refreshUser();
      await queryClient.invalidateQueries();
      toast.success(`Berpindah ke ${res.sekolah?.nama_sekolah || "sekolah aktif"}`);
    },
    onError: () => {
      toast.error("Gagal berpindah sekolah aktif");
    },
  });

  if (!user || userSchools.length <= 1) return null;

  const active =
    userSchools.find((s) => s.id_sekolah === user.id_sekolah) ||
    userSchools.find((s) => s.is_primary) ||
    userSchools[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 hidden md:inline-flex">
          <Building2 className="h-3.5 w-3.5 text-primary" />
          <span className="max-w-[140px] truncate">{active?.sekolah?.nama_sekolah || "Pilih Sekolah"}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-xs">Pindah Sekolah / Lembaga</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {userSchools.map((item) => {
          const isCurrent = item.id_sekolah === user.id_sekolah;
          return (
            <DropdownMenuItem
              key={item.id_sekolah}
              onClick={() => {
                if (!isCurrent) switchMutation.mutate(item.id_sekolah);
              }}
              className="flex items-center justify-between text-xs cursor-pointer"
            >
              <span className="truncate">{item.sekolah?.nama_sekolah}</span>
              {isCurrent && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
