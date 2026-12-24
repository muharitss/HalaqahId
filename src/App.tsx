import { useEffect } from "react";
import { HelmetProvider } from "react-helmet-async";
import { RouterProvider } from "react-router-dom";
import { AuthProvider } from "@/features/auth/components/auth-provider";
import { TenantProvider } from "@/store/tenant-context";
import { useAuthStore } from "@/store/useAuthStore";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/lib/react-query";
import { router } from "@/routes";
import { Toaster } from "@/components/ui/sonner";
import { AnalyticsWrapper } from "@/components/custom/seo/AnalyticsWrapper";
import { useTenantTheme } from "@/hooks/useTenantTheme";
import { ErrorBoundary } from "@/components/custom/ErrorBoundary";
import "./App.css";

const TenantThemeWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useTenantTheme();
  return <>{children}</>;
};

function App() {
  useEffect(() => {
    useAuthStore.getState().refreshUser();
  }, []);

  return (
    <HelmetProvider>
      <AnalyticsWrapper>
        <QueryClientProvider client={queryClient}>
          <TenantProvider>
            <TenantThemeWrapper>
              {/* AuthProvider wraps the application to preserve compatability facades */}
              <AuthProvider>
                <ErrorBoundary>
                  <RouterProvider router={router} />
                </ErrorBoundary>
                <Toaster
                  position="top-center"
                  richColors
                  closeButton
                />
              </AuthProvider>
            </TenantThemeWrapper>
          </TenantProvider>
          {import.meta.env.DEV && (
            <div className="hidden md:block">
              <ReactQueryDevtools initialIsOpen={false} />
            </div>
          )}
        </QueryClientProvider>
      </AnalyticsWrapper>
    </HelmetProvider>
  );
}

export default App;
