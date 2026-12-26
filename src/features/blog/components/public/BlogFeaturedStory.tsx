import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { BlogPostSummary } from "../../api";
import { formatBlogDate } from "../../utils/blogUtils";
import { BlogAuthorAvatar } from "./BlogAuthorAvatar";
import { BlogCoverImage } from "./BlogCoverImage";

interface BlogFeaturedStoryProps {
  post: BlogPostSummary;
}

export function BlogFeaturedStory({ post }: BlogFeaturedStoryProps) {
  const publishedDate = formatBlogDate(post.published_at);
  const authorName = post.author?.name || "Admin";

  return (
    <article className="group grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
      <div className="lg:col-span-7">
        <Link
          to={`/blog/${post.slug}`}
          className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <BlogCoverImage
            src={post.thumbnail}
            alt={post.title}
            radius="2xl"
            priority
          />
        </Link>
      </div>

      <div className="flex flex-col gap-4 lg:col-span-5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Badge className="border-0 bg-[#ECF4E3] px-3 py-1 font-semibold text-[#3B6806] hover:bg-[#ECF4E3] dark:bg-primary/15 dark:text-primary">
            Pilihan Editor
          </Badge>
          {post.category && (
            <Link
              to={`/blog?category=${encodeURIComponent(post.category.slug)}`}
              className="font-medium text-[#5E685C] transition-colors hover:text-[#141A14] dark:text-muted-foreground dark:hover:text-foreground"
            >
              {post.category.name}
            </Link>
          )}
        </div>

        <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight text-[#141A14] transition-colors group-hover:text-[#3B6806] dark:text-foreground dark:group-hover:text-primary sm:text-[28px] sm:leading-[1.28]">
          <Link to={`/blog/${post.slug}`}>{post.title}</Link>
        </h2>

        {post.excerpt && (
          <p className="mt-0 text-[15px] leading-relaxed text-[#3D453C] dark:text-foreground/80 line-clamp-3">
            {post.excerpt}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-[#5E685C] dark:text-muted-foreground">
          <BlogAuthorAvatar name={authorName} size="md" />
          <span className="font-semibold text-[#141A14] dark:text-foreground">
            {authorName}
          </span>
          {publishedDate && (
            <>
              <span className="text-[#5E685C]/60 dark:text-muted-foreground/60">•</span>
              <span>{publishedDate}</span>
            </>
          )}
          <span className="text-[#5E685C]/60 dark:text-muted-foreground/60">•</span>
          <span>{post.reading_time} menit baca</span>
        </div>

        <div className="pt-1">
          <Link
            to={`/blog/${post.slug}`}
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[#3B6806] transition-colors hover:text-[#2F5405] dark:text-primary dark:hover:text-primary/80"
          >
            <span>Baca artikel</span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
