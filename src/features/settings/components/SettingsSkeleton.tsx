import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function SettingsHubSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat pengaturan"
      className="w-full max-w-5xl mx-auto space-y-5 pb-6"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 flex-1 min-w-0">
          <Skeleton className="h-7 w-44 rounded-lg" />
          <Skeleton className="h-4 w-full max-w-md rounded-md" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-9 w-48 sm:w-60 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </div>

      <Separator />

      {/* Summary strip skeleton */}
      <Card className="p-0 overflow-hidden shadow-sm">
        <CardContent className="p-0">
          <div className="flex items-center justify-between gap-4 p-4 sm:px-5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <Skeleton className="h-11 w-11 rounded-full shrink-0" />
              <div className="space-y-2 flex-1 max-w-sm">
                <Skeleton className="h-4 w-44 rounded-md" />
                <Skeleton className="h-3 w-56 rounded-md" />
              </div>
            </div>
            <Skeleton className="h-8 w-28 rounded-md shrink-0 hidden sm:block" />
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-4 p-4 sm:px-5 bg-muted/40">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
              <div className="space-y-2 flex-1 max-w-sm">
                <Skeleton className="h-4 w-40 rounded-md" />
                <Skeleton className="h-2 w-48 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-8 w-32 rounded-md shrink-0 hidden sm:block" />
          </div>
        </CardContent>
      </Card>

      {/* Section card skeletons */}
      {[3, 4].map((rows, cardIdx) => (
        <div key={cardIdx} className="space-y-2">
          <Skeleton className="h-4 w-44 rounded-md" />
          <Card className="p-0 overflow-hidden shadow-sm">
            <CardContent className="p-0 divide-y divide-border">
              {Array.from({ length: rows }).map((_, rowIdx) => (
                <div
                  key={rowIdx}
                  className="flex items-center justify-between gap-4 p-4 sm:px-5"
                >
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                    <div className="space-y-1.5 flex-1 max-w-md">
                      <Skeleton className="h-4 w-40 rounded-md" />
                      <Skeleton className="h-3 w-64 max-w-full rounded-md" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-4 rounded-sm shrink-0" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ))}

      {/* Bottom 2-column skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start">
        <div className="space-y-2">
          <Skeleton className="h-4 w-40 rounded-md" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-28 rounded-md" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      </div>

      <span className="sr-only">Memuat data pengaturan...</span>
    </div>
  );
}

export interface SettingsDetailSkeletonProps {
  showSubNav?: boolean;
  fieldCount?: number;
  className?: string;
}

export function SettingsDetailSkeleton({
  showSubNav = true,
  fieldCount = 4,
  className,
}: SettingsDetailSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Memuat detail pengaturan"
      className={cn("w-full space-y-6 text-left pb-12", className)}
    >
      {/* Header */}
      <div className="flex items-center gap-3 pt-1">
        <Skeleton className="h-9 w-9 rounded-xl shrink-0" />
        <div className="space-y-2 flex-1 max-w-md">
          <Skeleton className="h-6 w-48 rounded-md" />
          <Skeleton className="h-4 w-full max-w-sm rounded-md" />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {showSubNav && (
          <div className="hidden md:flex w-[220px] shrink-0 flex-col gap-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-9 w-full rounded-lg" />
            ))}
          </div>
        )}

        <div className="flex-1 min-w-0 w-full max-w-3xl">
          <Card className="shadow-sm">
            <CardContent className="p-6 space-y-5">
              <div className="space-y-2">
                <Skeleton className="h-5 w-44 rounded-md" />
                <Skeleton className="h-3.5 w-72 max-w-full rounded-md" />
              </div>

              {Array.from({ length: fieldCount }).map((_, idx) => (
                <div key={idx} className="space-y-2">
                  <Skeleton className="h-3.5 w-28 rounded-md" />
                  <Skeleton className="h-9 w-full rounded-md" />
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <Skeleton className="h-9 w-24 rounded-md" />
                <Skeleton className="h-9 w-36 rounded-md" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <span className="sr-only">Memuat formulir pengaturan...</span>
    </div>
  );
}
