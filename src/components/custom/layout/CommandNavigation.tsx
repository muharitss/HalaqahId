import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { FeatureGate } from "@/components/ui/FeatureGate";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { Term } from "@/components/ui/Term";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isPlatformSuperadminUser } from "@/routes/guards";
import { useTenant } from "@/store/tenant-context";
import { resolveTerminologyLabel } from "@/hooks/useTerminology";
import {
  getAllNavigableItems,
  type NavigableSearchItem,
} from "@/config/navigation";

interface CommandNavigationProps {
  variant?: "desktop" | "mobile";
}

export function CommandNavigation({ variant = "desktop" }: CommandNavigationProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { terminology } = useTenant();

  const isPlatformSuperadmin = isPlatformSuperadminUser(user);

  const groupedItems = useMemo(() => {
    if (!user) return [];
    const items = getAllNavigableItems(user.role, { isPlatformSuperadmin });
    const map = new Map<string, NavigableSearchItem[]>();
    for (const item of items) {
      const existing = map.get(item.groupTitle);
      if (existing) {
        existing.push(item);
      } else {
        map.set(item.groupTitle, [item]);
      }
    }
    return Array.from(map.entries());
  }, [user, isPlatformSuperadmin]);

  useEffect(() => {
    if (variant !== "desktop") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [variant]);

  if (!user) return null;

  const isMac =
    typeof navigator !== "undefined" &&
    /mac/i.test(navigator.platform || navigator.userAgent);

  const handleSelect = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <>
      {variant === "mobile" ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(true)}
          aria-label="Cari halaman"
          className="h-9 w-9 text-muted-foreground hover:text-foreground"
        >
          <Search className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          aria-label="Cari halaman"
          className="h-9 w-48 lg:w-64 justify-between gap-2 bg-muted/40 hover:bg-muted/70 text-muted-foreground font-normal px-3 border-border/80 shadow-none"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Search className="h-4 w-4 shrink-0" />
            <span className="truncate text-sm">Cari halaman…</span>
          </span>
          <kbd className="pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            {isMac ? "⌘K" : "Ctrl K"}
          </kbd>
        </Button>
      )}

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Navigasi Cepat"
        description="Cari dan buka halaman HalaqahId"
      >
        <CommandInput placeholder="Cari halaman, fitur, atau pengaturan…" />
        <CommandList className="max-h-[360px]">
          <CommandEmpty>Halaman tidak ditemukan.</CommandEmpty>
          {groupedItems.map(([groupTitle, items], groupIdx) => (
            <div key={groupTitle}>
              {groupIdx > 0 && <CommandSeparator />}
              <CommandGroup heading={groupTitle}>
                {items.map((item) => {
                  const IconComp = item.icon;
                  const resolvedLabel = item.termCode
                    ? `${item.termPrefix || ""}${resolveTerminologyLabel(terminology, item.termCode)}`
                    : item.label;
                  const searchValue = [
                    resolvedLabel,
                    item.label,
                    item.workspaceLabel,
                    item.groupTitle,
                    item.keywords,
                  ]
                    .filter(Boolean)
                    .join(" ");

                  let node = (
                    <CommandItem
                      key={item.id}
                      value={searchValue}
                      onSelect={() => handleSelect(item.path)}
                      className="gap-2.5 cursor-pointer"
                    >
                      <IconComp className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate">
                        {item.termCode ? (
                          <>
                            {item.termPrefix || ""}
                            <Term code={item.termCode} />
                          </>
                        ) : (
                          item.label
                        )}
                      </span>
                      {item.workspaceLabel && (
                        <span className="text-xs text-muted-foreground shrink-0">
                          {item.workspaceLabel}
                        </span>
                      )}
                    </CommandItem>
                  );

                  if (item.featureCode) {
                    node = (
                      <FeatureGate key={`cmd-feature-${item.id}`} code={item.featureCode}>
                        {node}
                      </FeatureGate>
                    );
                  }

                  if (item.permission) {
                    node = (
                      <PermissionGate key={`cmd-perm-${item.id}`} permission={item.permission}>
                        {node}
                      </PermissionGate>
                    );
                  }

                  return node;
                })}
              </CommandGroup>
            </div>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
