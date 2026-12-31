import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1, label: "Biodata Santri" },
  { num: 2, label: "Data Wali & WA" },
  { num: 3, label: "Unggah Berkas" },
];

export function PpdbFormStepper({ currentStep }: { currentStep: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Tahapan formulir pendaftaran" className="w-full space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {STEPS.map((step) => {
          const isDone = step.num < currentStep;
          const isActive = step.num === currentStep;
          return (
            <div key={step.num} className="space-y-2">
              <div
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  isDone && "bg-[#336400] dark:bg-primary",
                  isActive && "bg-[#5ea500] dark:bg-primary",
                  !isDone && !isActive && "bg-border"
                )}
              />
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    isDone && "bg-[#e2f6d4] text-[#336400] dark:bg-primary/20 dark:text-primary",
                    isActive && "bg-[#477e00] text-white",
                    !isDone && !isActive && "bg-muted text-muted-foreground"
                  )}
                >
                  {isDone ? <Check className="h-3 w-3" /> : step.num}
                </span>
                <span
                  className={cn(
                    "text-xs truncate",
                    isActive ? "font-semibold text-foreground" : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
