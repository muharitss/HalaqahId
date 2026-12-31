import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface KeuanganSubNavProps {
  antreanCount?: number;
}

const ITEMS = [
  { label: "Tagihan & Kas", path: "/kepala-muhafidz/keuangan", exact: true },
  { label: "Verifikasi Transfer", path: "/kepala-muhafidz/keuangan/verifikasi", showBadge: true },
  { label: "Pengaturan & Beasiswa", path: "/kepala-muhafidz/keuangan/pengaturan" },
];

export function KeuanganSubNav({ antreanCount = 0 }: KeuanganSubNavProps) {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navigasi modul keuangan"
      className="flex items-center gap-6 border-b border-border overflow-x-auto"
    >
      {ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.path
          : pathname.startsWith(item.path);
        return (
          <Link
            key={item.path}
            to={item.path}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 pb-3 text-sm whitespace-nowrap border-b-2 transition-colors",
              isActive
                ? "border-primary text-foreground font-semibold"
                : "border-transparent text-muted-foreground hover:text-foreground font-medium"
            )}
          >
            <span>{item.label}</span>
            {item.showBadge && antreanCount > 0 && (
              <Badge className="h-5 min-w-5 px-1.5 rounded-full text-[11px] font-semibold tabular-nums">
                {antreanCount}
              </Badge>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
