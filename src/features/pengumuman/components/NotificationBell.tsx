import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Pin, ArrowRight, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import {
  differenceInMinutes,
  differenceInHours,
  differenceInDays,
  format,
} from "date-fns";
import { id as localeId } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/features/auth/components/auth-provider";
import { getErrorMessage } from "@/utils/error";
import { isKepalaRole, Role } from "@/types/domain/enums";
import { cn } from "@/lib/utils";
import { notifikasiService } from "../api/services/notifikasiService";
import { usePengumumanUnreadCount, usePengumumanList } from "../api/queries/usePengumumanQueries";
import { usePengumumanMutations } from "../api/mutations/usePengumumanMutations";
import {
  groupNotificationsByCategory,
  resolveNotificationTarget,
} from "../utils/notificationHelpers";
import { PengumumanDetailDialog } from "./PengumumanDetailDialog";
import type { NotifikasiItem, PengumumanItem } from "../types";

export function NotificationBell() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PengumumanItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const { user } = useAuth();
  const { data: unreadPengumumanCount = 0 } = usePengumumanUnreadCount();
  const { markAsReadMutation } = usePengumumanMutations();

  const { data: unreadNotifCount = 0 } = useQuery({
    queryKey: ["notifikasi", "unread-count"],
    queryFn: notifikasiService.getUnreadCount,
    refetchInterval: 60000,
    enabled: Boolean(user),
  });

  const { data: notifList = [], isLoading: isLoadingNotif } = useQuery({
    queryKey: ["notifikasi", "list"],
    queryFn: notifikasiService.getNotifikasi,
    enabled: Boolean(user) && open,
  });

  const { data: pengumumanResult } = usePengumumanList({
    active_only: true,
    limit: 5,
  });

  const markNotifReadMutation = useMutation({
    mutationFn: (id: number) => notifikasiService.markRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifikasi"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menandai notifikasi dibaca"));
    },
  });

  const markAllNotifReadMutation = useMutation({
    mutationFn: () => notifikasiService.markAllRead(),
    onSuccess: () => {
      toast.success("Semua notifikasi ditandai sudah dibaca");
      void queryClient.invalidateQueries({ queryKey: ["notifikasi"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessage(err, "Gagal menandai semua notifikasi"));
    },
  });

  const totalUnread = unreadNotifCount + unreadPengumumanCount;
  const recentList = pengumumanResult?.data || [];
  const groupedNotifs = groupNotificationsByCategory(notifList);

  const targetPath =
    user?.role === Role.SUPERADMIN || (user && isKepalaRole(user.role))
      ? "/kepala-muhafidz/pengumuman"
      : "/muhafidz/pengumuman";

  const handleMarkAsRead = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    markAsReadMutation.mutate(id);
  };

  const handleItemClick = (item: PengumumanItem) => {
    setSelectedItem(item);
    setIsDetailOpen(true);
    setOpen(false);
  };

  const handleNotifClick = (notif: NotifikasiItem) => {
    if (!notif.is_read) {
      markNotifReadMutation.mutate(notif.id_notifikasi);
    }
    const target = resolveNotificationTarget(notif, user?.role);
    if (target) {
      setOpen(false);
      navigate(target.path);
    }
  };

  const formatTimeAgo = (dateStr?: string | null) => {
    if (!dateStr) return "";
    try {
      const date = new Date(dateStr);
      if (Number.isNaN(date.getTime())) return "";
      const now = new Date();
      const diffMins = differenceInMinutes(now, date);
      if (diffMins < 1) return "Baru saja";
      if (diffMins < 60) return `${diffMins}m lalu`;
      const diffHours = differenceInHours(now, date);
      if (diffHours < 24) return `${diffHours}j lalu`;
      const diffDays = differenceInDays(now, date);
      if (diffDays < 7) return `${diffDays}h lalu`;
      return format(date, "dd MMM", { locale: localeId });
    } catch {
      return "";
    }
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9 rounded-full focus-visible:ring-2"
            aria-label={
              totalUnread > 0
                ? `Notifikasi & Pengumuman (${totalUnread} belum dibaca)`
                : "Notifikasi & Pengumuman"
            }
          >
            <Bell className="h-5 w-5 text-muted-foreground transition-colors hover:text-foreground" />
            {totalUnread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground ring-2 ring-background tabular-nums">
                {totalUnread > 99 ? "99+" : totalUnread}
              </span>
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          className="w-80 sm:w-96 p-0 shadow-sm border-border"
          sideOffset={8}
        >
          <Tabs defaultValue="notifikasi" className="w-full">
            <div className="border-b px-3 pt-3 pb-2 bg-muted/20 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold text-sm text-foreground">
                  Notifikasi &amp; Pengumuman
                </h4>
                {totalUnread > 0 && (
                  <Badge
                    variant="secondary"
                    className="text-[11px] font-medium px-2 py-0.5 tabular-nums"
                  >
                    {totalUnread} baru
                  </Badge>
                )}
              </div>
              <TabsList className="grid grid-cols-2 h-8 w-full">
                <TabsTrigger value="notifikasi" className="text-xs tabular-nums">
                  Notifikasi {unreadNotifCount > 0 ? `(${unreadNotifCount})` : ""}
                </TabsTrigger>
                <TabsTrigger value="pengumuman" className="text-xs tabular-nums">
                  Pengumuman{" "}
                  {unreadPengumumanCount > 0 ? `(${unreadPengumumanCount})` : ""}
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="notifikasi" className="m-0">
              {unreadNotifCount > 0 && (
                <div className="flex justify-end px-3 py-1.5 border-b bg-muted/10">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[11px] text-primary hover:text-primary gap-1"
                    disabled={markAllNotifReadMutation.isPending}
                    onClick={() => markAllNotifReadMutation.mutate()}
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Tandai semua dibaca
                  </Button>
                </div>
              )}
              <ScrollArea className="max-h-80">
                {isLoadingNotif ? (
                  <div className="p-3 space-y-2.5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="space-y-1.5">
                        <Skeleton className="h-3.5 w-2/3" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    ))}
                  </div>
                ) : groupedNotifs.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm text-muted-foreground">
                    Belum ada notifikasi.
                  </div>
                ) : (
                  <div>
                    {groupedNotifs.map((group) => (
                      <div key={group.category} className="border-b last:border-b-0">
                        <div className="flex items-center justify-between px-3 py-1.5 bg-muted/40 text-[11px] font-medium text-muted-foreground">
                          <span>{group.label}</span>
                          {group.unreadCount > 0 && (
                            <span className="tabular-nums text-foreground">
                              {group.unreadCount} belum dibaca
                            </span>
                          )}
                        </div>
                        <div className="divide-y divide-border">
                          {group.items.map((notif) => {
                            const action = resolveNotificationTarget(notif, user?.role);
                            return (
                              <button
                                key={notif.id_notifikasi}
                                type="button"
                                onClick={() => handleNotifClick(notif)}
                                className={cn(
                                  "w-full p-3 text-left transition-colors hover:bg-muted/50 flex flex-col gap-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                                  !notif.is_read ? "bg-muted/20" : "bg-card"
                                )}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {!notif.is_read && (
                                      <span
                                        className="h-2 w-2 rounded-full bg-primary shrink-0"
                                        aria-label="Belum dibaca"
                                      />
                                    )}
                                    <p
                                      className={cn(
                                        "text-xs text-foreground line-clamp-1",
                                        !notif.is_read
                                          ? "font-semibold"
                                          : "font-medium"
                                      )}
                                    >
                                      {notif.judul}
                                    </p>
                                  </div>
                                  <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0 tabular-nums">
                                    {formatTimeAgo(notif.created_at)}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                                  {notif.pesan}
                                </p>
                                {action && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary pt-0.5">
                                    {action.label}
                                    <ArrowRight className="h-3 w-3" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>

            <TabsContent value="pengumuman" className="m-0">
              <ScrollArea className="max-h-80">
                {recentList.length === 0 ? (
                  <div className="py-10 px-4 text-center text-sm text-muted-foreground">
                    Tidak ada pengumuman saat ini.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentList.map((item) => {
                      const isUnread = item.is_read === false;
                      return (
                        <div
                          key={item.id_pengumuman}
                          onClick={() => handleItemClick(item)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleItemClick(item);
                            }
                          }}
                          className={cn(
                            "p-3.5 text-left transition-colors hover:bg-muted/50 cursor-pointer group flex flex-col gap-1.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                            isUnread ? "bg-muted/20" : "bg-card"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              {item.is_pinned && (
                                <span
                                  className="inline-flex items-center text-muted-foreground shrink-0"
                                  title="Disematkan"
                                >
                                  <Pin className="h-3 w-3 -rotate-45 fill-current" />
                                </span>
                              )}
                              {isUnread && (
                                <span
                                  className="h-2 w-2 rounded-full bg-primary shrink-0"
                                  aria-label="Belum dibaca"
                                />
                              )}
                              <p
                                className={cn(
                                  "text-xs text-foreground line-clamp-1 group-hover:text-primary transition-colors",
                                  isUnread ? "font-semibold" : "font-medium"
                                )}
                              >
                                {item.judul}
                              </p>
                            </div>

                            <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0 tabular-nums">
                              {formatTimeAgo(item.created_at)}
                            </span>
                          </div>

                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {item.isi}
                          </p>

                          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
                            <span className="truncate max-w-[200px]">
                              {item.creator?.name
                                ? `Oleh: ${item.creator.name}`
                                : "Admin"}
                            </span>
                            {isUnread && (
                              <button
                                type="button"
                                onClick={(e) =>
                                  handleMarkAsRead(item.id_pengumuman, e)
                                }
                                className="text-[11px] font-medium text-primary hover:underline shrink-0"
                              >
                                Tandai dibaca
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>

              <div className="border-t p-2.5 bg-muted/30">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-xs font-medium"
                  onClick={() => setOpen(false)}
                >
                  <Link
                    to={targetPath}
                    className="flex items-center justify-center gap-1.5"
                  >
                    <span>Lihat Semua Pengumuman</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </PopoverContent>
      </Popover>

      <PengumumanDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        item={selectedItem}
        onMarkAsRead={(id) => markAsReadMutation.mutate(id)}
        canManage={false}
      />
    </>
  );
}
