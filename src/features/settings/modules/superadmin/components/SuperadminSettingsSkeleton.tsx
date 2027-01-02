import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function SuperadminSettingsSkeleton() {
  return (
    <div
      className="w-full space-y-6 text-left pb-24 md:pb-12"
      aria-busy="true"
      aria-label="Memuat konfigurasi platform"
    >
      {/* Header Row Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-56 rounded-md" />
              <Skeleton className="h-5 w-24 rounded-full hidden sm:block" />
            </div>
            <Skeleton className="h-4 w-72 sm:w-96 rounded-md" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-28 rounded-full" />
          <Skeleton className="h-8 w-32 rounded-md" />
        </div>
      </div>

      {/* Mobile Horizontal Scrollable Tabs Skeleton */}
      <div className="flex md:hidden items-center gap-2 overflow-hidden">
        <Skeleton className="h-8 w-32 rounded-full shrink-0" />
        <Skeleton className="h-8 w-28 rounded-full shrink-0" />
        <Skeleton className="h-8 w-32 rounded-full shrink-0" />
      </div>

      {/* Desktop 2-Column Workspace Skeleton */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        <aside className="hidden md:flex w-[220px] shrink-0 flex-col gap-5">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 mx-3 rounded" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28 mx-3 rounded" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        </aside>

        <div className="flex-1 min-w-0 w-full max-w-3xl">
          <Card className="rounded-xl border border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border pb-4 space-y-2">
              <Skeleton className="h-5 w-48 rounded-md" />
              <Skeleton className="h-4 w-80 max-w-full rounded-md" />
            </CardHeader>
            <CardContent className="pt-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28 rounded" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-9 w-full md:w-1/2 rounded-md" />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-36 rounded-md" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
