import * as React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface SettingsSectionCardProps {
  title: string;
  count?: number;
  headerBadge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function SettingsSectionCard({
  title,
  count,
  headerBadge,
  children,
  className,
}: SettingsSectionCardProps) {
  return (
    <section className={cn("space-y-2", className)}>
      <div className="flex flex-wrap items-center gap-2 px-0.5">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        {typeof count === "number" && (
          <span className="inline-flex items-center justify-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
            {count}
          </span>
        )}
        {headerBadge}
      </div>
      <Card className="p-0 overflow-hidden shadow-sm">
        <CardContent className="p-0 divide-y divide-border">
          {children}
        </CardContent>
      </Card>
    </section>
  );
}
