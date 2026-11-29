import { Info, Trash2, ChevronLeft, LogOut, ArrowLeft, Bot, Link as LinkIcon, Building2, Layers, Target, GraduationCap, Sliders, UserCircle, Tv } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SettingItem } from "../components/SettingItem";
import { Settings } from "@/components/custom/typed-text";
import { Separator } from "@/components/ui/separator";
import { useSettingsPage } from "../hooks/useSettingsPage";

export default function SettingsPage() {
  const {
    navigate,
    logout,
    isImpersonating,
    isKepala,
    basePath,
    dashboardPath,
    handleBackToSuperadmin,
    handleCopyDisplayLink,
    handleCopyPortalWaliLink,
  } = useSettingsPage();

  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-in fade-in duration-500">
      <div className="flex items-center gap-6 border-b pb-8">
        <Button variant="outline" size="icon" onClick={() => navigate(dashboardPath)} className="rounded-full h-10 w-10 shrink-0">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="space-y-1">
          <Settings/>
        </div>
      </div>

      <div className="space-y-6">
        {/* GRUP 0: AKUN */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase text-muted-foreground ml-1">Akun</h3>
          <Card>
            <SettingItem
              icon={<UserCircle size={18} className="text-primary" />}
              title="Profil Saya"
              description="Lihat dan perbarui informasi pribadi Anda"
              onClick={() => navigate(isKepala ? "/kepala-muhafidz/profil" : "/muhafidz/profil")}
            />
          </Card>
        </section>

        {/* GRUP 1: PROFIL & AI */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase text-muted-foreground ml-1">Fitur Tambahan</h3>
          <Card>
            <SettingItem 
              icon={<Bot size={18} className="text-blue-500" />}
              title="Tahfidz AI"
              description="Asisten virtual hafalan santri"
              onClick={() => navigate(isKepala ? "/kepala-muhafidz/tahfidzai" : "/muhafidz/tahfidzai")}
            />
            {isKepala && (
              <>
                <SettingItem 
                  icon={<Building2 size={18} className="text-primary" />}
                  title="Profil Sekolah"
                  description="Kelola informasi dan alamat sekolah Anda"
                  onClick={() => navigate("/kepala-muhafidz/profil-sekolah")}
                />
                <SettingItem 
                  icon={<Layers size={18} className="text-violet-500" />}
                  title="Kategori Setoran"
                  description="Kelola kategori kustom setoran Al-Quran"
                  onClick={() => navigate("/kepala-muhafidz/settings/kategori")}
                />
                <SettingItem 
                  icon={<Sliders size={18} className="text-pink-500" />}
                  title="Form Setoran"
                  description="Atur kolom kustom untuk form setoran"
                  onClick={() => navigate("/kepala-muhafidz/settings/form-setoran")}
                />
                <SettingItem 
                  icon={<Target size={18} className="text-orange-500" />}
                  title="Target Setoran"
                  description="Atur target hafalan fleksibel untuk santri"
                  onClick={() => navigate("/kepala-muhafidz/settings/target")}
                />
                <SettingItem 
                  icon={<GraduationCap size={18} className="text-emerald-500" />}
                  title="Pengaturan Ujian"
                  description="Kelola kriteria dan rumus kelulusan ujian"
                  onClick={() => navigate("/kepala-muhafidz/settings/ujian")}
                />

              </>
            )}
          </Card>
        </section>

        {/* GRUP 2: SISTEM & INFO */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase text-muted-foreground ml-1">Informasi</h3>
          <Card className="overflow-hidden border-primary/5 shadow-sm">
            <SettingItem 
              icon={<Info size={18} />}
              title="Informasi & SOP"
              description="Pedoman penggunaan dan peraturan"
              onClick={() => navigate(`${basePath}/info`)}
            />
            {isKepala && (
              <>
                <SettingItem 
                  icon={<Tv size={18} className="text-blue-500" />}
                  title="Salin Link Display Layar Kelas (Smart TV)"
                  description="Tautan ber-token untuk tampilan layar TV / proyektor kelas"
                  onClick={handleCopyDisplayLink}
                />
                <SettingItem 
                  icon={<LinkIcon size={18} className="text-emerald-500" />}
                  title="Salin Link Portal Wali Santri"
                  description="Bagikan ke orang tua / wali santri (login via NIS & OTP WhatsApp)"
                  onClick={handleCopyPortalWaliLink}
                />
                <SettingItem 
                  icon={<Trash2 size={18} className="text-destructive" />}
                  title="Tempat Sampah"
                  description="Pulihkan data muhafiz atau halaqah"
                  onClick={() => navigate(`${basePath}/trash`)}
                />
              </>
            )}
          </Card>
        </section>

        {/* GRUP 3: TINDAKAN KHUSUS (Impersonate & Logout) */}
        <section className="space-y-3">
           <h3 className="text-xs font-bold uppercase text-muted-foreground ml-1">Sesi</h3>
           <Card className="overflow-hidden border-primary/5 shadow-sm">
              {isImpersonating && (
                <>
                  <SettingItem 
                    icon={<ArrowLeft size={18} className="text-yellow-600" />}
                    title="Kembali ke Admin"
                    description="Keluar dari mode impersonasi"
                    onClick={handleBackToSuperadmin}
                  />
                  <Separator />
                </>
              )}
              <SettingItem 
                icon={<LogOut size={18} className="text-destructive" />}
                title="Keluar Aplikasi"
                description="Akhiri sesi Anda sekarang"
                onClick={logout}
              />
           </Card>
        </section>
      </div>
    </div>
  );
}
