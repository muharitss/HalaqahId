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
import { AlertCircle, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { muhafizService } from "../../../api";
import { getErrorMessage } from "@/utils/error";
import { Term } from "@/components/ui/Term";
import { useTerminology } from "@/hooks/useTerminology";

const akunSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter"),
  email: z.string().trim().email("Email tidak valid"),
  nomor_telepon: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^[0-9+\-\s()]{8,20}$/.test(val),
      "Format nomor telepon tidak valid (8-20 karakter)"
    )
    .optional(),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

type AkunFormValues = z.infer<typeof akunSchema>;

interface AkunFormProps {
  onSuccess?: () => void;
}

export function AkunForm({ onSuccess }: AkunFormProps) {
  const labelMuhafiz = useTerminology("MUHAFIZ");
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
      const response = await muhafizService.createMuhafiz({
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
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="create-muhafiz-name">Nama *</Label>
        <Input
          id="create-muhafiz-name"
          {...register("name")}
          placeholder={`Masukkan nama ${labelMuhafiz.toLowerCase()}`}
          disabled={isLoading}
        />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="create-muhafiz-email">Email *</Label>
        <Input
          id="create-muhafiz-email"
          type="email"
          {...register("email")}
          placeholder="contoh@lembaga.id"
          disabled={isLoading}
        />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="create-muhafiz-phone">
          Nomor Telepon <span className="text-xs text-muted-foreground font-normal">(opsional)</span>
        </Label>
        <Input
          id="create-muhafiz-phone"
          {...register("nomor_telepon")}
          placeholder="Contoh: 081234567890"
          disabled={isLoading}
        />
        {errors.nomor_telepon && (
          <p className="text-xs text-destructive">{errors.nomor_telepon.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="create-muhafiz-password">Password *</Label>
        <div className="relative">
          <Input
            id="create-muhafiz-password"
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
            {showPassword ? (
              <EyeOff className="h-4 w-4 text-muted-foreground" />
            ) : (
              <Eye className="h-4 w-4 text-muted-foreground" />
            )}
          </Button>
        </div>
        {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
      </div>

      <Button type="submit" className="w-full gap-2" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Membuat Akun...
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" />
            Buat Akun <Term code="MUHAFIZ" />
          </>
        )}
      </Button>

      <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center text-xl font-bold text-primary">
              {emailSent ? "Akun Berhasil Dibuat!" : "Akun Dibuat, Email Verifikasi Gagal"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-sm mt-2">
              {emailSent ? (
                <>
                  Akun {labelMuhafiz.toLowerCase()} telah berhasil didaftarkan.
                  <br />
                  <br />
                  Harap informasikan untuk memeriksa inbox atau folder spam email guna{" "}
                  <strong>memverifikasi akun</strong> sebelum login.
                </>
              ) : (
                <>
                  Akun {labelMuhafiz.toLowerCase()} telah didaftarkan, tetapi sistem gagal mengirim email verifikasi.
                  <br />
                  <br />
                  Silakan gunakan menu <strong>Kirim Ulang Verifikasi</strong> pada detail akun.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center mt-4">
            <AlertDialogAction
              onClick={() => {
                setShowSuccessDialog(false);
                if (onSuccess) onSuccess();
              }}
              className="w-full sm:w-auto"
            >
              Tutup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
