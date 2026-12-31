import { ChevronRight } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { getInitials } from "../utils/displayRotation";

interface SantriCardProps {
  id: number;
  nama: string;
  halaqah: string;
  large?: boolean;
  latestSetoranLabel?: string;
}

export function SantriCard({
  id,
  nama,
  halaqah,
  large = false,
  latestSetoranLabel,
}: SantriCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const targetSearch = large
    ? (() => {
        const sp = new URLSearchParams(location.search);
        sp.set("mode", "tv");
        return `?${sp.toString()}`;
      })()
    : location.search;

  const openDetail = () =>
    navigate({ pathname: `santri/${id}`, search: targetSearch });

  return (
    <button
      type="button"
      onClick={openDetail}
      className={`group w-full text-left rounded-xl border border-[#E4E4E7] dark:border-border bg-white dark:bg-card hover:border-[#5EA500] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EA500]/50 transition-colors cursor-pointer ${
        large ? "p-5" : "p-4"
      }`}
    >
      <div className={`flex items-center ${large ? "gap-4" : "gap-3"}`}>
        <div
          aria-hidden="true"
          className={`${
            large ? "h-12 w-12 text-base" : "h-10 w-10 text-xs"
          } rounded-full bg-[#F4F4F5] dark:bg-muted border border-[#E4E4E7] dark:border-border text-[#09090B] dark:text-foreground font-bold flex items-center justify-center shrink-0`}
        >
          {getInitials(nama)}
        </div>

        <div className="flex-1 min-w-0">
          <p
            className={`${
              large ? "text-lg lg:text-xl" : "text-sm"
            } font-bold text-[#09090B] dark:text-foreground truncate leading-snug`}
          >
            {nama}
          </p>
          <p
            className={`${
              large ? "text-sm" : "text-xs"
            } text-[#52525B] dark:text-muted-foreground truncate mt-0.5`}
          >
            {halaqah || "Tanpa Halaqah"}
          </p>
        </div>

        <ChevronRight
          aria-hidden="true"
          className={`${
            large ? "h-5 w-5" : "h-4 w-4"
          } text-[#52525B] dark:text-muted-foreground shrink-0 group-hover:text-[#336400] transition-colors`}
        />
      </div>

      {latestSetoranLabel && (
        <div className="mt-3 pt-2.5 border-t border-[#E4E4E7] dark:border-border flex items-center gap-1.5 text-xs font-medium text-[#336400] dark:text-[#7ccf00] truncate">
          <span aria-hidden="true">✓</span>
          <span className="truncate">{latestSetoranLabel}</span>
        </div>
      )}
    </button>
  );
}
