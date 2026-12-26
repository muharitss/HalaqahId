import React from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { BlogCategory } from "../../api";

interface BlogFilterToolbarProps {
  categories: BlogCategory[];
  categoryQuery: string;
  tagQuery: string;
  searchQuery: string;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onClearSearch: () => void;
  onCategorySelect: (slug: string) => void;
  onResetFilters: () => void;
}

const PILL_ACTIVE =
  "bg-[#141A14] text-white hover:bg-[#141A14]/90 dark:bg-foreground dark:text-background dark:hover:bg-foreground/90";
const PILL_INACTIVE =
  "bg-[#F7F9F5] text-[#3D453C] hover:bg-[#ECF4E3]/80 hover:text-[#141A14] dark:bg-muted/40 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground";

export function BlogFilterToolbar({
  categories,
  categoryQuery,
  tagQuery,
  searchQuery,
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  onClearSearch,
  onCategorySelect,
  onResetFilters,
}: BlogFilterToolbarProps) {
  const isAllActive = !categoryQuery && !tagQuery;
  const hasFilter = Boolean(categoryQuery || tagQuery || searchQuery);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 border-b border-border/80 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Filter kategori artikel"
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            role="tab"
            aria-selected={isAllActive}
            onClick={() => onCategorySelect("")}
            className={cn(
              "h-9 shrink-0 rounded-full px-4 text-xs font-medium",
              isAllActive ? PILL_ACTIVE : PILL_INACTIVE
            )}
          >
            Semua
          </Button>
          {categories.map((cat) => {
            const isActive = categoryQuery === cat.slug;
            return (
              <Button
                key={cat.id_category}
                type="button"
                variant="ghost"
                size="sm"
                role="tab"
                aria-selected={isActive}
                onClick={() => onCategorySelect(cat.slug)}
                className={cn(
                  "h-9 shrink-0 rounded-full px-4 text-xs font-medium",
                  isActive ? PILL_ACTIVE : PILL_INACTIVE
                )}
              >
                {cat.name}
              </Button>
            );
          })}
        </div>

        <form onSubmit={onSearchSubmit} className="relative w-full shrink-0 lg:w-[280px]">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#5E685C] dark:text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            placeholder="Cari artikel"
            aria-label="Cari artikel"
            className="h-10 rounded-lg border-border/80 bg-[#F7F9F5] pl-9 pr-9 text-sm shadow-none placeholder:text-[#5E685C] focus-visible:border-[#4A7F0A]/60 focus-visible:ring-[#4A7F0A]/20 dark:bg-muted/30 dark:placeholder:text-muted-foreground"
          />
          {searchInput && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClearSearch}
              aria-label="Hapus pencarian"
              className="absolute right-1 top-1/2 size-7 -translate-y-1/2 rounded-md text-[#5E685C] hover:text-foreground dark:text-muted-foreground"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </form>
      </div>

      {hasFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#5E685C] dark:text-muted-foreground">
          <div className="flex flex-wrap items-center gap-2">
            <span>Menampilkan filter:</span>
            {categoryQuery && (
              <span className="rounded-full bg-[#ECF4E3] px-2.5 py-0.5 font-medium text-[#3B6806] dark:bg-primary/15 dark:text-primary">
                Kategori: {categories.find((c) => c.slug === categoryQuery)?.name || categoryQuery}
              </span>
            )}
            {tagQuery && (
              <span className="rounded-full bg-[#ECF4E3] px-2.5 py-0.5 font-medium text-[#3B6806] dark:bg-primary/15 dark:text-primary">
                Tag: #{tagQuery}
              </span>
            )}
            {searchQuery && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium text-foreground">
                “{searchQuery}”
              </span>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-7 px-2 text-xs font-medium text-[#3B6806] hover:text-[#2F5405] dark:text-primary"
          >
            Reset filter
          </Button>
        </div>
      )}
    </div>
  );
}
