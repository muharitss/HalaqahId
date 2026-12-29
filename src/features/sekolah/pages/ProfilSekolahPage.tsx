import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ProfilSekolahInfo } from "../components/ProfilSekolahInfo";
import { ProfilSekolahForm } from "../components/ProfilSekolahForm";
import { useProfilSekolah } from "../hooks/useProfilSekolah";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Edit, ChevronLeft, RefreshCw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";
import { useAuthStore } from "@/store/useAuthStore";
import { Role } from "@/types/domain/enums";

export default function ProfilSekolahPage() {
  const {
    sekolah,
    loading,
    isError,
    error,
    hasSchool,
    saving,
    rotatingToken,
    updateProfile,
    rotateDisplayToken,
    refetch,
  } = useProfilSekolah();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const navigate = useNavigate();
  const labelSekolah = useTerminology("SEKOLAH");
  const userRole = useAuthStore((s) => s.user?.role);
  const canEditSchool = userRole === Role.ADMIN || userRole === Role.SUPERADMIN;

  if (!hasSchool) {
    return (
      <div className="space-y-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate("/kepala-muhafidz/settings")}
          className="gap-1.5"
        >
          <ChevronLeft className="h-4 w-4" />
          Kembali ke Pengaturan
        </Button>
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Tidak Ada Afiliasi {labelSekolah}</AlertTitle>
          <AlertDescription>
            Akun Anda saat ini belum terhubung ke {labelSekolah.toLowerCase()} tertentu.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }

  if (isError || !sekolah) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : `Gagal memuat profil ${labelSekolah.toLowerCase()}.`;

    return (
      <Alert variant="destructive" className="space-y-3">
        <div className="flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <div className="space-y-2 flex-1">
            <AlertTitle>Gagal Memuat Data</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Coba Lagi
            </Button>
          </div>
        </div>
      </Alert>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate("/kepala-muhafidz/settings")}
            className="rounded-full h-9 w-9 shrink-0 shadow-sm"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Profil <Term code="SEKOLAH" />
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Kelola informasi dan profil {labelSekolah.toLowerCase()} Anda.
            </p>
          </div>
        </div>

        {canEditSchool && (
          <div className="flex items-center gap-2">
            <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="shadow-sm">
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Profil
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Edit Profil <Term code="SEKOLAH" /></DialogTitle>
                  <DialogDescription>
                    Ubah informasi nama dan alamat {labelSekolah.toLowerCase()} Anda di sini.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4 max-h-[70vh] overflow-y-auto pr-2">
                  <ProfilSekolahForm
                    sekolah={sekolah}
                    saving={saving}
                    onSubmit={updateProfile}
                    onSuccess={() => setIsEditOpen(false)}
                  />
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      <div className="mt-6">
        <ProfilSekolahInfo
          sekolah={sekolah}
          onRotateDisplayToken={canEditSchool ? rotateDisplayToken : undefined}
          rotatingToken={rotatingToken}
        />
      </div>
    </div>
  );
}
