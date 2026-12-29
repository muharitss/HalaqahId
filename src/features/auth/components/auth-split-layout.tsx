import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/custom/theme/ThemeToggle";
import { SEO } from "@/components/custom/seo/SEO";
import { useTenant } from "@/store/tenant-context";
import { LoginCarousel } from "./login-carousel";
import { LoginHeader } from "./login-header";
import { LoginFooter } from "./login-footer";

interface AuthSplitLayoutProps {
  seoTitle: string;
  seoDescription: string;
  heading: string;
  subheading: string;
  children: ReactNode;
}

export function AuthSplitLayout({
  seoTitle,
  seoDescription,
  heading,
  subheading,
  children,
}: AuthSplitLayoutProps) {
  const { brand } = useTenant();
  const appName = brand?.nama_aplikasi;
  const resolvedTitle = appName ? `${seoTitle} - ${appName}` : seoTitle;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background-light dark:bg-background-dark">
      <SEO title={resolvedTitle} description={seoDescription} robots="noindex, follow" />
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <div className="relative hidden w-1/2 h-full lg:block border-r border-white/10">
        <LoginHeader />
        <LoginCarousel />
      </div>

      <div className="relative flex w-full flex-col items-center justify-center p-6 dark:bg-background-dark lg:w-1/2 overflow-y-auto min-h-screen">
        <div className="mx-auto w-full max-w-md space-y-8 py-10 flex-1 flex flex-col justify-center">
          <div className="lg:hidden pb-2">
            <LoginHeader variant="mobile" />
          </div>

          <div className="space-y-2 text-center lg:text-left">
            <h2 className="text-3xl font-bold tracking-tight text-text-primary-light dark:text-text-primary-dark">
              {heading}
            </h2>
            <p className="text-text-secondary-light dark:text-text-secondary-dark">
              {subheading}
            </p>
          </div>

          {children}
        </div>

        <LoginFooter />
      </div>
    </div>
  );
}
