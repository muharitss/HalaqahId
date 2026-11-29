import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faUser, faEnvelope, faLock, faBuilding, faMapMarkerAlt, faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useRegisterForm } from "../hooks/useRegisterForm";

export function RegisterForm() {
  const {
    register,
    handleSubmit,
    errors,
    isLoading,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    showSuccessDialog,
    setShowSuccessDialog,
    slugStatus,
    emailStatus,
    onSlugChange,
    registeredSlug,
    onSubmit,
    navigate,
  } = useRegisterForm();

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {/* Profil Admin */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Data Administrator</h3>
        
        <div className="space-y-2">
          <Label htmlFor="name">Nama Lengkap</Label>
          <div className="relative">
            <div className="absolute left-3 top-2 text-muted-foreground">
              <FontAwesomeIcon icon={faUser} />
            </div>
            <Input
              id="name"
              placeholder="Fulan bin Fulan"
              className="pl-10"
              disabled={isLoading}
              {...register("name")}
            />
          </div>
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <div className="absolute left-3 top-2 text-muted-foreground">
              <FontAwesomeIcon icon={faEnvelope} />
            </div>
            <Input
              id="email"
              type="email"
              placeholder="admin@ponpes.com"
              className="pl-10"
              disabled={isLoading}
              {...register("email")}
            />
          </div>
          {emailStatus === "checking" && <p className="text-xs text-muted-foreground">Memeriksa ketersediaan email...</p>}
          {emailStatus === "taken" && <p className="text-xs text-destructive">Email sudah digunakan akun lain.</p>}
          {emailStatus === "available" && <p className="text-xs text-emerald-600 dark:text-emerald-400">Email tersedia.</p>}
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <div className="absolute left-3 top-2 text-muted-foreground">
                <FontAwesomeIcon icon={faLock} />
              </div>
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="********"
                className="pl-10 pr-10"
                disabled={isLoading}
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
              </button>
            </div>
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
            <div className="relative">
              <div className="absolute left-3 top-2 text-muted-foreground">
                <FontAwesomeIcon icon={faLock} />
              </div>
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="password"
                className="pl-10 pr-10"
                disabled={isLoading}
                {...register("confirmPassword")}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                <FontAwesomeIcon icon={showConfirmPassword ? faEyeSlash : faEye} />
              </button>
            </div>
            {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
          </div>
        </div>
      </div>

      <div className="my-4 border-t border-border"></div>

      {/* Profil Sekolah */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Data Sekolah / Pondok</h3>
        
        <div className="space-y-2">
          <Label htmlFor="nama_sekolah">Nama Lembaga</Label>
          <div className="relative">
            <div className="absolute left-3 top-2 text-muted-foreground">
              <FontAwesomeIcon icon={faBuilding} />
            </div>
            <Input
              id="nama_sekolah"
              placeholder="Ponpes Al-Hikmah"
              className="pl-10"
              disabled={isLoading}
              {...register("nama_sekolah")}
            />
          </div>
          {errors.nama_sekolah && <p className="text-xs text-destructive">{errors.nama_sekolah.message}</p>}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="slug">Slug / Subdomain Lembaga</Label>
            <span className="text-[11px] text-muted-foreground font-mono">
              {registeredSlug ? `${registeredSlug}.halaqah.id` : "ponpes-al-hikmah.halaqah.id"}
            </span>
          </div>
          <Input
            id="slug"
            placeholder="ponpes-al-hikmah"
            disabled={isLoading}
            {...register("slug", {
              onChange: () => onSlugChange(),
            })}
            className="font-mono text-sm"
          />
          {slugStatus === "checking" && <p className="text-xs text-muted-foreground">Memeriksa ketersediaan slug...</p>}
          {slugStatus === "available" && <p className="text-xs text-emerald-600 dark:text-emerald-400">Slug tersedia.</p>}
          {slugStatus === "taken" && <p className="text-xs text-destructive">Slug sudah digunakan, pilih yang lain.</p>}
          {errors.slug && <p className="text-xs text-destructive">{errors.slug.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="alamat">Alamat Lembaga (Opsional)</Label>
          <div className="relative">
            <div className="absolute left-3 top-2 text-muted-foreground">
              <FontAwesomeIcon icon={faMapMarkerAlt} />
            </div>
            <Input
              id="alamat"
              placeholder="Jl. Merdeka No. 10, Jakarta"
              className="pl-10"
              disabled={isLoading}
              {...register("alamat")}
            />
          </div>
          {errors.alamat && <p className="text-xs text-destructive">{errors.alamat.message}</p>}
        </div>
      </div>

      <Button type="submit" className="w-full mt-6" disabled={isLoading}>
        {isLoading ? (
          <>
            <FontAwesomeIcon icon={faSpinner} className="mr-2 h-4 w-4 animate-spin" />
            Mendaftarkan...
          </>
        ) : (
          "Daftar Sekarang"
        )}
      </Button>

      <div className="mt-4 text-center text-sm text-muted-foreground">
        Sudah memiliki akun?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Masuk di sini
        </Link>
      </div>

      <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-2xl font-bold text-primary">Pendaftaran Berhasil!</AlertDialogTitle>
            <AlertDialogDescription className="text-center text-base mt-2">
              Akun & tenant lembaga (<strong>{registeredSlug}</strong>) Anda telah berhasil didaftarkan. <br/><br/>
              Silakan periksa kotak masuk (inbox) atau folder spam email Anda untuk <strong>memverifikasi akun</strong> sebelum melakukan login.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center mt-6">
            <AlertDialogAction onClick={() => navigate("/login")} className="w-full sm:w-auto">
              Menuju Halaman Login
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

