import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  resultCount?: number;
  totalCount?: number;
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  resultCount,
  totalCount,
}: SearchBarProps) {
  return (
    <div className="w-full md:max-w-xs space-y-1.5">
      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52525B] dark:text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          placeholder={placeholder || "Cari nama santri atau halaqah..."}
          aria-label="Cari nama santri atau halaqah"
          className="pl-9 pr-9 h-10 text-sm rounded-lg border-[#E4E4E7] dark:border-border bg-white dark:bg-card focus-visible:ring-2 focus-visible:ring-[#5EA500]/30 focus-visible:border-[#5EA500]"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Hapus pencarian"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md text-[#52525B] hover:text-[#09090B]"
            onClick={() => onChange("")}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      {typeof resultCount === "number" && typeof totalCount === "number" && (
        <p className="text-xs text-[#52525B] dark:text-muted-foreground tabular-nums">
          {resultCount} dari {totalCount} santri ditemukan
        </p>
      )}
    </div>
  );
}
