import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { platformService } from "@/features/ekosistem/api/platformService";
import { useAuthStore } from "@/store/useAuthStore";
import { isKepalaRole } from "@/types/domain/enums";

import { useProfilMuhafiz } from "../hooks/useProfilMuhafiz";
import { AvatarCard } from "../components/AvatarCard";
import { EditProfilForm } from "../components/EditProfilForm";
import { InfoHalaqahCard } from "../components/InfoHalaqahCard";
import { GantiPasswordForm } from "../components/GantiPasswordForm";

export default function ProfilMuhafizPage() {
  const navigate = useNavigate();
  const {
    user,
    profileDetail,
    isUpdatingFoto,
    handleUpdateFoto,
    isEditingProfil,
    isSubmittingProfil,
    setIsEditingProfil,
    handleUpdateProfil,
    handleCancelEditProfil,
    isEditingPassword,
    isSubmittingPassword,
    setIsEditingPassword,
    handleGantiPassword,
    handleCancelEditPassword,
  } = useProfilMuhafiz();

  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [deactivating, setDeactivating] = useState(false);

  if (!user) return null;

  const handleDeactivateSelf = async () => {
    setDeactivating(true);
    try {
      await platformService.deactivateSelf();
      toast.success("Akun Anda telah dinonaktifkan");
      await useAuthStore.getState().logout();
      navigate("/login");
    } catch {
      toast.error("Gagal menonaktifkan akun");
    } finally {
      setDeactivating(false);
    }
  };

  const basePath = isKepalaRole(user.role)
    ? "/kepala-muhafidz/settings"
    : "/muhafidz/settings";

  return (
    <div className="space-y-6 max-w-2xl mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center gap-4 border-b pb-6">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(basePath)}
          className="rounded-full h-10 w-10 shrink-0"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="space-y-0.5">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">Profil Saya</h1>
          <p className="text-xs text-muted-foreground">
            Kelola informasi pribadi akun Anda.
          </p>
        </div>
      </div>

      {/* 1. Avatar Card */}
      <AvatarCard
        user={user}
        profileDetail={profileDetail}
        isUpdatingFoto={isUpdatingFoto}
        onUpdateFoto={handleUpdateFoto}
      />

      {/* 2. Edit Info Pribadi */}
      <EditProfilForm
        user={user}
        profileDetail={profileDetail}
        isEditing={isEditingProfil}
        isSubmitting={isSubmittingProfil}
        onEdit={() => setIsEditingProfil(true)}
        onCancel={handleCancelEditProfil}
        onSave={handleUpdateProfil}
      />

      {/* 3. Info Halaqah (Read-Only) */}
      <InfoHalaqahCard user={user} />

      {/* 4. Ganti Password (Collapsible) */}
      <GantiPasswordForm
        isExpanded={isEditingPassword}
        isSubmitting={isSubmittingPassword}
        onToggle={() => setIsEditingPassword((v) => !v)}
        onCancel={handleCancelEditPassword}
        onSave={handleGantiPassword}
      />

      {/* 5. Zona Berbahaya */}
      <Card className="border-destructive/30 bg-destructive/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-destructive flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Nonaktifkan Akun Saya
          </CardTitle>
          <CardDescription className="text-xs">
            Menonaktifkan akun akan menghentikan akses login Anda sementara hingga diaktifkan kembali oleh Admin.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" size="sm" onClick={() => setDeactivateOpen(true)}>
            Nonaktifkan Akun
          </Button>
        </CardContent>
      </Card>

      <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Konfirmasi Penonaktifan Akun</DialogTitle>
            <DialogDescription className="text-xs">
              Ketik email Anda (<strong>{user.email}</strong>) untuk menonaktifkan akun sendiri.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-xs">Konfirmasi Email</Label>
            <Input
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder={user.email}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeactivateOpen(false)}>Batal</Button>
            <Button
              variant="destructive"
              disabled={deactivating || confirmEmail.trim() !== user.email}
              onClick={handleDeactivateSelf}
            >
              {deactivating ? "Memproses..." : "Ya, Nonaktifkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <div className="text-center pt-4 border-t border-dashed">
        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
          HalaqahId Information System
        </p>
      </div>
    </div>
  );
}
