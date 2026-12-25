import { useEffect, useState } from "react";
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
  const [locationKey, setLocationKey] = useState(
    () => `${router.state.location.pathname}${router.state.location.search}`
  );

  useEffect(() => {
    useAuthStore.getState().refreshUser();
  }, []);

  useEffect(() => {
    return router.subscribe((state) => {
      const next = `${state.location.pathname}${state.location.search}`;
      setLocationKey((prev) => (prev === next ? prev : next));
    });
  }, []);

  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AnalyticsWrapper>
          <TenantProvider locationKey={locationKey}>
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
        </AnalyticsWrapper>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
