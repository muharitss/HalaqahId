import { useThemeStore, type Theme } from "@/store/useThemeStore";
import { cn } from "@/lib/utils";

const THEME_LABELS: Record<Theme, string> = {
  light: "Terang",
  dark: "Gelap",
  system: "Sistem",
};

interface ThemeSegmentedControlProps {
  options?: Theme[];
  fullWidthOnMobile?: boolean;
}

export function ThemeSegmentedControl({
  options = ["light", "dark", "system"],
  fullWidthOnMobile = false,
}: ThemeSegmentedControlProps) {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  const normalizedTheme: Theme = options.includes(theme)
    ? theme
    : options[0] ?? "light";

  return (
    <div
      role="radiogroup"
      aria-label="Tampilan Aplikasi"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border bg-muted p-0.5",
        fullWidthOnMobile && "w-full sm:w-auto"
      )}
    >
      {options.map((opt) => {
        const isActive = normalizedTheme === opt;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => setTheme(opt)}
            className={cn(
              "inline-flex h-7 items-center justify-center rounded-md px-2.5 text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              fullWidthOnMobile && "flex-1 sm:flex-none",
              isActive
                ? "bg-background font-medium text-foreground shadow-xs border border-border/80"
                : "font-normal text-foreground/75 hover:text-foreground"
            )}
          >
            {THEME_LABELS[opt]}
          </button>
        );
      })}
    </div>
  );
}
