import { Link } from "react-router-dom";
import type { BlogPostSummary } from "../../api";
import { formatBlogDate } from "../../utils/blogUtils";
import { BlogAuthorAvatar } from "./BlogAuthorAvatar";
import { BlogCoverImage } from "./BlogCoverImage";

interface BlogArticleCardProps {
  post: BlogPostSummary;
}

export function BlogArticleCard({ post }: BlogArticleCardProps) {
  const publishedDate = formatBlogDate(post.published_at);
  const authorName = post.author?.name || "Admin";

  return (
    <article className="group flex h-full flex-col">
      <Link
        to={`/blog/${post.slug}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-xl"
      >
        <BlogCoverImage src={post.thumbnail} alt={post.title} radius="xl" />
      </Link>

      <div className="mt-4 flex flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {post.category && (
            <>
              <Link
                to={`/blog?category=${encodeURIComponent(post.category.slug)}`}
                className="font-semibold text-[#3B6806] transition-colors hover:text-[#2F5405] dark:text-primary dark:hover:text-primary/80"
              >
                {post.category.name}
              </Link>
              <span className="text-[#5E685C]/60 dark:text-muted-foreground/60">•</span>
            </>
          )}
          <span className="text-[#5E685C] dark:text-muted-foreground">
            {post.reading_time} menit baca
          </span>
        </div>

        <h3 className="font-display text-lg font-semibold leading-snug tracking-tight text-[#141A14] transition-colors group-hover:text-[#3B6806] dark:text-foreground dark:group-hover:text-primary line-clamp-2">
          <Link to={`/blog/${post.slug}`}>{post.title}</Link>
        </h3>

        {post.excerpt && (
          <p className="mt-0 text-[15px] leading-relaxed text-[#5E685C] dark:text-muted-foreground line-clamp-2">
            {post.excerpt}
          </p>
        )}

        <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-[#5E685C] dark:text-muted-foreground">
          <BlogAuthorAvatar name={authorName} size="sm" />
          <span className="truncate font-medium text-[#3D453C] dark:text-foreground/85">
            {authorName}
          </span>
          {publishedDate && (
            <>
              <span className="text-[#5E685C]/60 dark:text-muted-foreground/60">•</span>
              <span className="shrink-0">{publishedDate}</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
