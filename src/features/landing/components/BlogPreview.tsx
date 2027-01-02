import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Calendar, User, Clock } from "lucide-react";
import { blogService, type BlogPostSummary } from "@/features/blog/api";
import { formatBlogDate } from "@/features/blog/utils/blogUtils";

interface BlogPreviewProps {
  section?: {
    title?: string;
    subtitle?: string;
  };
}

export const BlogPreview: React.FC<BlogPreviewProps> = ({ section }) => {
  const { data: posts = [], isLoading: loading } = useQuery<BlogPostSummary[]>({
    queryKey: ["landing-blog-preview"],
    queryFn: async () => {
      const res = await blogService.getPosts({ limit: 3 });
      if (res && res.success && Array.isArray(res.data?.posts)) {
        return res.data.posts;
      }
      return [];
    },
    staleTime: 60_000,
    retry: 1,
  });

  if (!loading && posts.length === 0) {
    return null;
  }

  const labelText = section?.title || "Artikel Terbaru";
  const headingText = section?.subtitle || "Wawasan & Edukasi Pengelolaan Tahfidz";

  return (
    <section className="bg-[var(--pub-surface)] border-y border-[var(--pub-border)] py-16 lg:py-20 text-left">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 xl:px-0 space-y-10">
        {/* Title & Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3 max-w-[680px]">
            <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
              {labelText}
            </span>
            <h2 className="text-[28px] leading-[36px] sm:text-[32px] sm:leading-[40px] font-semibold tracking-[-0.02em] text-[var(--pub-ink)]">
              {headingText}
            </h2>
            <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)]">
              Dapatkan info terkini, tips, dan strategi mengajar Al-Quran secara efektif dari para praktisi pendidikan tahfidz berpengalaman.
            </p>
          </div>

          <Link
            to="/blog"
            className="inline-flex self-start sm:self-auto items-center gap-2 h-10 px-5 rounded-[8px] border border-[var(--pub-border)] bg-[var(--pub-bg)] hover:bg-[var(--pub-muted)] text-[14px] leading-[20px] font-medium text-[var(--pub-ink)] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Lihat Semua Artikel</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="animate-pulse bg-[var(--pub-muted)] rounded-[16px] h-72 border border-[var(--pub-border)]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {posts.map((post) => (
              <article
                key={post.id_post}
                className="rounded-[16px] border border-[var(--pub-border)] bg-[var(--pub-bg)] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {post.thumbnail && (
                    <img
                      src={post.thumbnail}
                      alt={post.title}
                      className="w-full h-44 object-cover border-b border-[var(--pub-border)]"
                    />
                  )}
                  <div className="p-6 space-y-3">
                    {post.category && (
                      <span className="inline-flex items-center rounded-full bg-[var(--pub-meadow)] px-3 py-1 text-[12px] leading-[16px] font-semibold text-[var(--pub-moss)]">
                        {post.category.name}
                      </span>
                    )}
                    <h3 className="text-[18px] leading-[26px] font-semibold text-[var(--pub-ink)] hover:text-[var(--pub-moss)] transition-colors line-clamp-2">
                      <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>
                    <p className="mt-0 text-[14px] leading-[22px] text-[var(--pub-slate)] line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-[var(--pub-border)] flex items-center justify-between gap-2 text-[12px] leading-[16px] text-[var(--pub-slate)]">
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <User className="w-3.5 h-3.5 text-[var(--pub-moss)] shrink-0" />
                    <span className="truncate">{post.author?.name || "Admin"}</span>
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[var(--pub-moss)]" />
                      {formatBlogDate(post.published_at)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[var(--pub-moss)]" />
                      {post.reading_time} Min
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
