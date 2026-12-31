import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

interface SantriCardProps {
  id: number;
  nama: string;
  halaqah: string;
  large?: boolean;
}

function getInitials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
}

export function SantriCard({ id, nama, halaqah, large = false }: SantriCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const targetSearch = large
    ? (() => {
        const sp = new URLSearchParams(location.search);
        sp.set("mode", "tv");
        return `?${sp.toString()}`;
      })()
    : location.search;

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => navigate({ pathname: `santri/${id}`, search: targetSearch })}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          navigate({ pathname: `santri/${id}`, search: targetSearch });
        }
      }}
      className="group cursor-pointer border border-border bg-card shadow-sm hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 transition-colors"
    >
      <CardContent className={`${large ? "p-5 gap-4" : "p-4 gap-3.5"} flex items-center`}>
        <div
          aria-hidden="true"
          className={`${
            large ? "h-14 w-14 text-lg" : "h-10 w-10 text-sm"
          } rounded-lg bg-muted border border-border text-foreground font-semibold flex items-center justify-center shrink-0`}
        >
          {getInitials(nama)}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          <p
            className={`${
              large ? "text-xl lg:text-2xl" : "text-sm"
            } font-semibold text-foreground truncate leading-snug`}
          >
            {nama}
          </p>
          <Badge
            variant="secondary"
            className={`${
              large ? "text-sm px-2.5 py-0.5" : "text-xs px-2 py-0"
            } font-medium rounded-full`}
          >
            {halaqah || "Tanpa Halaqah"}
          </Badge>
        </div>

        <ChevronRight
          aria-hidden="true"
          className={`${
            large ? "h-5 w-5" : "h-4 w-4"
          } text-muted-foreground shrink-0 group-hover:text-primary transition-colors`}
        />
      </CardContent>
    </Card>
  );
}
