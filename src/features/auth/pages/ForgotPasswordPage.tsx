import { useTenant } from "@/store/tenant-context";
import { AuthSplitLayout } from "../components/auth-split-layout";
import { ForgotPasswordForm } from "../components/forgot-password-form";

export function ForgotPasswordPage() {
  const { brand } = useTenant();
  const appName = brand?.nama_aplikasi;

  return (
    <AuthSplitLayout
      seoTitle="Lupa Password"
      seoDescription="Atur ulang kata sandi akun Halaqah ID Anda."
      heading="Pemulihan Akun"
      subheading={
        appName
          ? `Atur ulang kata sandi portal ${appName}.`
          : "Atur ulang kata sandi akun Anda."
      }
    >
      <ForgotPasswordForm />
    </AuthSplitLayout>
  );
}
