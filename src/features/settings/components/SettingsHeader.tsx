import { Search, X, History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SettingsHeaderProps {
  title: string;
  subtitle: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  showSearch?: boolean;
  showAuditLog?: boolean;
  onAuditLogClick?: () => void;
}

export function SettingsHeader({
  title,
  subtitle,
  searchQuery,
  onSearchChange,
  onClearSearch,
  showSearch = true,
  showAuditLog = true,
  onAuditLogClick,
}: SettingsHeaderProps) {
  const hasActions = showSearch || (showAuditLog && Boolean(onAuditLogClick));

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground mt-1 max-w-[65ch] leading-relaxed">
          {subtitle}
        </p>
      </div>

      {hasActions && (
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
          {showSearch && (
            <div className="relative flex-1 sm:w-60 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari pengaturan..."
                aria-label="Cari pengaturan"
                className="pl-8 pr-8 h-9 bg-background"
              />
              {searchQuery && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Hapus pencarian"
                  onClick={onClearSearch}
                  className="absolute right-1 top-1 h-7 w-7 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}

          {showAuditLog && onAuditLogClick && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAuditLogClick}
              className="h-9 shrink-0 gap-1.5"
            >
              <History className="h-4 w-4 text-muted-foreground" />
              <span>Audit Log</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
