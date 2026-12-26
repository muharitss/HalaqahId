import { Link } from "react-router-dom";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type SharePlatform = "wa" | "fb" | "tw" | "copy";

interface BlogTagLink {
  tag: {
    id_tag?: number;
    name: string;
    slug: string;
  };
}

interface BlogDetailShareBarProps {
  tags?: BlogTagLink[];
  copied: boolean;
  onShare: (platform: SharePlatform) => void;
}

export function BlogDetailShareBar({
  tags,
  copied,
  onShare,
}: BlogDetailShareBarProps) {
  return (
    <div className="flex flex-col gap-4 border-t border-border/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        {tags && tags.length > 0 &&
          tags.map((item) => (
            <Link
              key={item.tag.slug}
              to={`/blog?tag=${encodeURIComponent(item.tag.slug)}`}
              className="rounded-full border border-border/80 bg-[#F7F9F5] px-3 py-1.5 text-xs font-medium text-[#3D453C] transition-colors hover:bg-[#ECF4E3] hover:text-[#3B6806] dark:bg-muted/40 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"
            >
              #{item.tag.name}
            </Link>
          ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium text-[#5E685C] dark:text-muted-foreground">
          Bagikan
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onShare("wa")}
          className="h-8 rounded-lg border-border/80 bg-background px-3 text-xs font-medium text-[#3D453C] shadow-none hover:bg-[#F7F9F5] dark:text-foreground/85 dark:hover:bg-muted/40"
        >
          WhatsApp
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onShare("fb")}
          className="h-8 rounded-lg border-border/80 bg-background px-3 text-xs font-medium text-[#3D453C] shadow-none hover:bg-[#F7F9F5] dark:text-foreground/85 dark:hover:bg-muted/40"
        >
          Facebook
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onShare("tw")}
          className="h-8 rounded-lg border-border/80 bg-background px-3 text-xs font-medium text-[#3D453C] shadow-none hover:bg-[#F7F9F5] dark:text-foreground/85 dark:hover:bg-muted/40"
        >
          X
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onShare("copy")}
          className="h-8 gap-1.5 rounded-lg border-border/80 bg-background px-3 text-xs font-medium text-[#3D453C] shadow-none hover:bg-[#F7F9F5] dark:text-foreground/85 dark:hover:bg-muted/40"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-[#3B6806] dark:text-primary" />
              <span>Disalin</span>
            </>
          ) : (
            <>
              <Link2 className="size-3.5" />
              <span>Salin Link</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
