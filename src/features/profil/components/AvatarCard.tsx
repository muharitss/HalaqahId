import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { Camera, Loader2, ShieldCheck, ShieldAlert } from "lucide-react";
import type { AuthUser } from "@/types/domain/auth";
import type { UserProfileDetail } from "../types";

interface AvatarCardProps {
  user: AuthUser;
  profileDetail?: UserProfileDetail | null;
  isUpdatingFoto?: boolean;
  onUpdateFoto?: (fotoUrl: string | null) => Promise<void>;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

function getRoleBadgeLabel(role: string): string {
  const map: Record<string, string> = {
    MUHAFIZ: "Muhafiz",
    ADMIN: "Admin",
    KOORDINATOR_TAHFIZ: "Koordinator",
    SUPERADMIN: "Superadmin",
  };
  return map[role] ?? role;
}

export function AvatarCard({ user, profileDetail, isUpdatingFoto, onUpdateFoto }: AvatarCardProps) {
  const initials = getInitials(user.name);
  const [fotoDialogOpen, setFotoDialogOpen] = useState(false);
  const [draftFotoUrl, setDraftFotoUrl] = useState(profileDetail?.foto_url || "");
  const currentFoto = profileDetail?.foto_url;

  return (
    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-muted/30 p-6 shadow-sm">
      {/* Avatar */}
      <div className="relative shrink-0">
        {currentFoto ? (
          <img
            src={currentFoto}
            alt={user.name}
            className="h-20 w-20 rounded-full object-cover shadow-md ring-4 ring-primary/10"
          />
        ) : (
          <div className="h-20 w-20 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-2xl font-bold text-primary-foreground shadow-md ring-4 ring-primary/10">
            {initials}
          </div>
        )}
        {/* Online dot */}
        <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-background" />
      </div>

      {/* Info */}
      <div className="flex-1 text-center sm:text-left space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight">{profileDetail?.nama_lengkap || user.name}</h2>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
          {onUpdateFoto && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs h-8 self-center sm:self-start"
              onClick={() => {
                setDraftFotoUrl(profileDetail?.foto_url || "");
                setFotoDialogOpen(true);
              }}
            >
              <Camera className="h-3.5 w-3.5" />
              Ubah Foto
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          {/* Role badge */}
          <Badge variant="secondary" className="text-xs font-medium">
            {getRoleBadgeLabel(user.role)}
          </Badge>

          {profileDetail?.spesialisasi && (
            <Badge variant="outline" className="text-xs">
              {profileDetail.spesialisasi}
            </Badge>
          )}

          {/* Verifikasi badge */}
          {user.is_verified ? (
            <Badge
              variant="outline"
              className="text-xs gap-1 border-emerald-500/40 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20"
            >
              <ShieldCheck className="w-3 h-3" />
              Terverifikasi
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="text-xs gap-1 border-amber-500/40 text-amber-600 bg-amber-50 dark:bg-amber-950/20"
            >
              <ShieldAlert className="w-3 h-3" />
              Belum Terverifikasi
            </Badge>
          )}
        </div>
      </div>

      <Dialog open={fotoDialogOpen} onOpenChange={setFotoDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Perbarui Foto Profil</DialogTitle>
            <DialogDescription>
              Unggah gambar profil baru (PNG, JPG, WebP maks 5 MB).
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <ImageUploadField
              label="Foto Profil"
              value={draftFotoUrl}
              onChange={setDraftFotoUrl}
              folder="halaqah/avatars"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFotoDialogOpen(false)} disabled={isUpdatingFoto}>
              Batal
            </Button>
            <Button
              disabled={isUpdatingFoto || !onUpdateFoto}
              onClick={async () => {
                if (!onUpdateFoto) return;
                await onUpdateFoto(draftFotoUrl.trim() || null);
                setFotoDialogOpen(false);
              }}
            >
              {isUpdatingFoto && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Simpan Foto
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
