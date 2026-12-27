import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserPlus, faSpinner, faExclamationCircle, faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { muhafizService } from "../../../api";
import { getErrorMessage } from "@/utils/error";

const akunSchema = z.object({
  name: z.string().min(3, "Nama minimal 3 karakter"),
  email: z.string().email("Email tidak valid"),
  nomor_telepon: z
    .string()
    .min(10, "Nomor telepon minimal 10 digit")
    .max(15, "Nomor telepon maksimal 15 digit")
    .regex(/^[0-9]+$/, "Nomor telepon hanya boleh berisi angka")
    .optional()
    .or(z.literal("")),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

type AkunFormValues = z.infer<typeof akunSchema>;

interface AkunFormProps {
  onSuccess?: () => void;
}

export function AkunForm({ onSuccess }: AkunFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [emailSent, setEmailSent] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AkunFormValues>({
    resolver: zodResolver(akunSchema),
    defaultValues: {
      name: "",
      email: "",
      nomor_telepon: "",
      password: "",
    },
  });

  const onSubmit = async (data: AkunFormValues) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await muhafizService.createMuhafiz({  // Ganti authService dengan muhafizService
        name: data.name,
        email: data.email,
        password: data.password,
        nomor_telepon: data.nomor_telepon || undefined,
      });
      
      if (response.success) {
        setEmailSent(response.data?.verification_email_sent !== false);
        reset();
        setShowSuccessDialog(true);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Gagal membuat akun"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <FontAwesomeIcon icon={faExclamationCircle} className="mr-2" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">Nama</Label>
        <Input
          id="name"
          {...register("name")}
          placeholder="Masukkan nama"
          disabled={isLoading}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          {...register("email")}
          placeholder="Masukkan email"
          disabled={isLoading}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="nomor_telepon">Nomor Telepon</Label>
        <Input
          id="nomor_telepon"
          {...register("nomor_telepon")}
          placeholder="Masukkan nomor telepon (contoh: 081234567890)"
          disabled={isLoading}
        />
        {errors.nomor_telepon && (
          <p className="text-sm text-destructive">{errors.nomor_telepon.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            {...register("password")}
            placeholder="Minimal 8 karakter"
            disabled={isLoading}
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 h-full w-10 hover:bg-transparent"
            onClick={() => setShowPassword(!showPassword)}
            disabled={isLoading}
          >
            <FontAwesomeIcon
              icon={showPassword ? faEyeSlash : faEye}
              className="h-4 w-4 text-muted-foreground"
            />
          </Button>
        </div>
        {errors.password && (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <>
            <FontAwesomeIcon icon={faSpinner} spin className="mr-2" />
            Membuat Akun...
          </>
        ) : (
          <>
            <FontAwesomeIcon icon={faUserPlus} className="mr-2" />
            Buat Akun Muhafiz
          </>
        )}
      </Button>

      <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-2xl font-bold text-primary">
              {emailSent ? "Akun Berhasil Dibuat!" : "Akun Dibuat, Email Verifikasi Gagal"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-base mt-2">
              {emailSent ? (
                <>
                  Akun muhafiz telah berhasil didaftarkan. <br/><br/>
                  Harap informasikan kepada muhafiz untuk memeriksa kotak masuk (inbox) atau folder spam email mereka guna <strong>memverifikasi akun</strong> sebelum dapat melakukan login.
                </>
              ) : (
                <>
                  Akun muhafiz telah berhasil didaftarkan, tetapi sistem gagal mengirim email verifikasi. <br/><br/>
                  Silakan gunakan menu <strong>Kirim Ulang Verifikasi</strong> pada daftar muhafiz atau verifikasi manual melalui menu Kelola User.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center mt-6">
            <AlertDialogAction onClick={() => {
              setShowSuccessDialog(false);
              if (onSuccess) onSuccess();
            }} className="w-full sm:w-auto">
              Tutup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
