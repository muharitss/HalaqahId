import { useTenant } from "@/store/tenant-context";
import { AuthSplitLayout } from "../components/auth-split-layout";
import { LoginForm } from "../components/login-form";

export function LoginPage() {
  const { brand } = useTenant();
  const appName = brand?.nama_aplikasi;

  return (
    <AuthSplitLayout
      seoTitle={appName ? "Masuk" : "Masuk ke Akun"}
      seoDescription="Masuk ke portal aplikasi Halaqah ID untuk mengelola halaqah dan setoran santri."
      heading="Assalamu'alaikum"
      subheading={
        appName ? `Silakan masuk ke portal ${appName}.` : "Silakan masuk ke akun Anda."
      }
    >
      <LoginForm />
    </AuthSplitLayout>
  );
}
