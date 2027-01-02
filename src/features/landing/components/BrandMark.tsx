import React from "react";
import { BookOpen } from "lucide-react";

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = "" }) => {
  return (
    <span className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      <span
        className="w-8 h-8 rounded-[8px] bg-[var(--pub-brand)] flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <BookOpen className="w-[18px] h-[18px] text-white" strokeWidth={1.8} />
      </span>
      <span className="text-[20px] leading-[28px] font-semibold tracking-tight text-[var(--pub-ink)] font-[family-name:var(--font-display)]">
        HalaqahId
      </span>
    </span>
  );
};
