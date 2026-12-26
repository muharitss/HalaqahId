import { Link } from "react-router-dom";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TocItem } from "../../utils/blogUtils";

interface BlogDetailTocProps {
  toc: TocItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function BlogDetailTocDesktop({ toc, activeId, onSelect }: BlogDetailTocProps) {
  return (
    <div className="sticky top-24 space-y-8">
      {toc.length > 0 && (
        <div className="space-y-3">
          <p className="mt-0 text-xs font-semibold uppercase tracking-[0.08em] text-[#5E685C] dark:text-muted-foreground">
            Daftar Isi
          </p>
          <nav
            aria-label="Daftar isi artikel"
            className="flex flex-col border-l-2 border-border/80"
          >
            {toc.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelect(item.id);
                  }}
                  className={cn(
                    "-ml-[2px] border-l-2 py-2 pl-4 text-xs leading-snug transition-colors line-clamp-2",
                    isActive
                      ? "border-[#4A7F0A] font-semibold text-[#141A14] dark:border-primary dark:text-foreground"
                      : "border-transparent font-normal text-[#5E685C] hover:border-border hover:text-[#141A14] dark:text-muted-foreground dark:hover:text-foreground"
                  )}
                >
                  {item.text}
                </a>
              );
            })}
          </nav>
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-border/80 bg-[#F7F9F5] p-5 dark:bg-muted/30">
        <p className="mt-0 text-xs font-semibold uppercase tracking-[0.06em] text-[#3B6806] dark:text-primary">
          HalaqahId
        </p>
        <p className="mt-0 text-[15px] font-semibold leading-snug text-[#141A14] dark:text-foreground">
          Catat setoran dan kirim laporan wali santri lebih mudah
        </p>
        <p className="mt-0 text-xs leading-relaxed text-[#5E685C] dark:text-muted-foreground">
          Coba pengelolaan halaqah digital secara gratis untuk lembaga Anda.
        </p>
        <Button
          asChild
          size="sm"
          className="h-9 w-full rounded-lg bg-[#4A7F0A] text-xs font-semibold text-white shadow-none hover:bg-[#3F6D08] dark:bg-primary dark:text-primary-foreground dark:hover:bg-primary/90"
        >
          <Link to="/register-tenant">Uji Coba Gratis</Link>
        </Button>
      </div>
    </div>
  );
}

export function BlogDetailTocMobile({ toc, activeId, onSelect }: BlogDetailTocProps) {
  if (toc.length === 0) return null;

  return (
    <Accordion
      type="single"
      collapsible
      defaultValue="toc"
      className="rounded-xl border border-border/80 bg-[#F7F9F5] px-4 dark:bg-muted/30"
    >
      <AccordionItem value="toc" className="border-b-0">
        <AccordionTrigger className="py-3.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#141A14] hover:no-underline dark:text-foreground">
          Daftar Isi
        </AccordionTrigger>
        <AccordionContent className="pb-4">
          <nav aria-label="Daftar isi artikel" className="flex flex-col gap-2">
            {toc.map((item, idx) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelect(item.id);
                  }}
                  className={cn(
                    "text-xs leading-snug transition-colors",
                    isActive
                      ? "font-semibold text-[#141A14] dark:text-foreground"
                      : "text-[#5E685C] hover:text-foreground dark:text-muted-foreground"
                  )}
                >
                  {idx + 1}. {item.text}
                </a>
              );
            })}
          </nav>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
