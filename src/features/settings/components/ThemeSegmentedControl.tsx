import { useRef, type KeyboardEvent } from "react";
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
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const normalizedTheme: Theme = options.includes(theme)
    ? theme
    : options[0] ?? "light";

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (options.length <= 1) return;
    let nextIndex = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIndex = (index + 1) % options.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIndex = (index - 1 + options.length) % options.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = options.length - 1;
    }
    if (nextIndex === -1) return;

    e.preventDefault();
    const nextOption = options[nextIndex];
    if (nextOption) {
      setTheme(nextOption);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Tampilan Aplikasi"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg border bg-muted p-0.5",
        fullWidthOnMobile && "w-full sm:w-auto"
      )}
    >
      {options.map((opt, idx) => {
        const isActive = normalizedTheme === opt;
        return (
          <button
            key={opt}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => setTheme(opt)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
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
