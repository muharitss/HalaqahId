import { useTenant } from "@/store/tenant-context";
import { AuthSplitLayout } from "../components/auth-split-layout";
import { ResetPasswordForm } from "../components/reset-password-form";

export function ResetPasswordPage() {
  const { brand } = useTenant();
  const appName = brand?.nama_aplikasi;

  return (
    <AuthSplitLayout
      seoTitle="Reset Password"
      seoDescription="Buat kata sandi baru untuk akun Halaqah ID Anda."
      heading="Reset Password"
      subheading={
        appName
          ? `Buat kata sandi baru untuk portal ${appName}.`
          : "Buat kata sandi baru untuk akun Anda."
      }
    >
      <ResetPasswordForm />
    </AuthSplitLayout>
  );
}
