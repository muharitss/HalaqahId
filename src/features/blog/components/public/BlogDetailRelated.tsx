import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { BlogRelatedPost } from "../../api";
import { formatBlogDate } from "../../utils/blogUtils";
import { BlogCoverImage } from "./BlogCoverImage";

interface BlogDetailRelatedProps {
  related: BlogRelatedPost[];
}

export function BlogDetailRelated({ related }: BlogDetailRelatedProps) {
  if (!related || related.length === 0) return null;

  return (
    <section
      aria-label="Artikel terkait"
      className="border-t border-border/80 bg-background py-14 sm:py-16"
    >
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#141A14] dark:text-foreground sm:text-[28px]">
            Artikel Terkait
          </h2>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[#3B6806] transition-colors hover:text-[#2F5405] dark:text-primary dark:hover:text-primary/80"
          >
            <span>Lihat semua artikel</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((item) => {
            const publishedDate = formatBlogDate(item.published_at, "long");
            return (
              <article key={item.id_post} className="group flex flex-col gap-4">
                <Link
                  to={`/blog/${item.slug}`}
                  className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <BlogCoverImage src={item.thumbnail} alt={item.title} radius="xl" />
                </Link>
                <div className="space-y-2">
                  <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-[#141A14] transition-colors group-hover:text-[#3B6806] dark:text-foreground dark:group-hover:text-primary line-clamp-2">
                    <Link to={`/blog/${item.slug}`}>{item.title}</Link>
                  </h3>
                  {publishedDate && (
                    <p className="mt-0 text-xs text-[#5E685C] dark:text-muted-foreground">
                      {publishedDate}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
