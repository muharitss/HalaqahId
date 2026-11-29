import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { komunikasiService } from "@/features/ekosistem/api/komunikasiService";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function NotificationBell({ enabled }: { enabled: boolean }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["notifikasi-unread-count"],
    queryFn: komunikasiService.getUnreadNotifikasiCount,
    enabled,
    refetchInterval: 60_000,
  });

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifikasi-list"],
    queryFn: komunikasiService.getNotifikasi,
    enabled: enabled && open,
  });

  const markReadMutation = useMutation({
    mutationFn: komunikasiService.markNotifikasiRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifikasi-unread-count"] });
      void queryClient.invalidateQueries({ queryKey: ["notifikasi-list"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: komunikasiService.markAllNotifikasiRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifikasi-unread-count"] });
      void queryClient.invalidateQueries({ queryKey: ["notifikasi-list"] });
    },
  });

  if (!enabled) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9" aria-label="Notifikasi">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span>Notifikasi</span>
            {unreadCount > 0 && <Badge variant="secondary" className="text-[10px]">{unreadCount}</Badge>}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={markAllMutation.isPending}
              onClick={() => markAllMutation.mutate()}
            >
              <CheckCheck className="h-3.5 w-3.5 mr-1" />
              Baca semua
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y">
          {isLoading ? (
            <div className="py-6 text-center text-xs text-muted-foreground">Memuat notifikasi...</div>
          ) : notifications.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">Belum ada notifikasi.</div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id_notifikasi}
                type="button"
                onClick={() => {
                  if (!n.is_read) {
                    markReadMutation.mutate(n.id_notifikasi);
                  }
                }}
                className={cn(
                  "w-full text-left px-3.5 py-2.5 hover:bg-muted/50 transition-colors flex flex-col gap-1",
                  !n.is_read && "bg-primary/5"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={cn("text-xs font-medium", !n.is_read && "font-semibold")}>
                    {n.judul}
                  </span>
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1" />}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{n.pesan}</p>
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: idLocale })}
                </span>
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
