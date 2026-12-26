import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface BlogCoverImageProps {
  src?: string | null;
  alt: string;
  radius?: "xl" | "2xl";
  priority?: boolean;
  className?: string;
}

export function BlogCoverImage({
  src,
  alt,
  radius = "xl",
  priority = false,
  className,
}: BlogCoverImageProps) {
  const radiusClass = radius === "2xl" ? "rounded-2xl" : "rounded-xl";

  return (
    <div
      className={cn(
        "relative aspect-[16/10] w-full overflow-hidden border border-border/80 bg-[#F4F7F0] dark:bg-muted/30",
        radiusClass,
        className
      )}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center bg-gradient-to-b from-[#F7FAF3] to-[#E7EFE0] dark:from-muted/20 dark:to-muted/40"
        >
          <div className="flex h-24 w-20 items-center justify-center rounded-t-full border border-[#60A50E]/25 bg-white/75 dark:border-primary/25 dark:bg-background/40">
            <BookOpen className="size-7 text-[#4A7F0A]/70 dark:text-primary/70" strokeWidth={1.5} />
          </div>
        </div>
      )}
    </div>
  );
}
