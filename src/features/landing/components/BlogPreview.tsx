import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Calendar, User, Clock } from "lucide-react";
import { blogService } from "@/features/blog/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface BlogPostSummary {
  id_post: number;
  title: string;
  slug: string;
  excerpt: string;
  published_at: string;
  reading_time: number;
  thumbnail?: string;
  category?: { name: string; slug: string };
  author?: { name: string };
}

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
        return res.data.posts as BlogPostSummary[];
      }
      return [];
    },
    staleTime: 60_000,
    retry: 1,
  });

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  };

  if (!loading && posts.length === 0) {
    return null;
  }

  const labelText = section?.title || "ARTIKEL TERBARU";
  const headingText = section?.subtitle || "Wawasan & Edukasi Pengelolaan Tahfidz";

  return (
    <section className="py-16 sm:py-24 bg-background border-b border-border text-left">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Title & Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-4">
          <div className="space-y-4 max-w-2xl">
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
              {labelText}
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight font-display">
              {headingText}
            </h3>
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              Dapatkan info terkini, tips, dan strategi mengajar Al-Quran secara efektif dari para praktisi pendidikan tahfidz berpengalaman.
            </p>
          </div>

          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-bold text-base shrink-0 transition-colors"
          >
            <span>Lihat Semua Artikel</span>
            <ArrowRight size={18} />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="animate-pulse bg-muted/40 dark:bg-muted/10 rounded-2xl h-80 border border-border/80"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {posts.map((post) => (
              <Card
                key={post.id_post}
                className="border border-border/85 bg-card overflow-hidden flex flex-col justify-between hover:shadow-xs transition-shadow duration-300 py-0 gap-0"
              >
                <div>
                  {post.thumbnail && (
                    <img
                      src={post.thumbnail}
                      alt={post.title}
                      className="w-full h-48 object-cover border-b border-border/40"
                    />
                  )}
                  <CardContent className="p-6 space-y-4">
                    {post.category && (
                      <Badge
                        variant="outline"
                        className="bg-primary/5 text-primary border-primary/20 hover:bg-primary/10 select-none"
                      >
                        {post.category.name}
                      </Badge>
                    )}
                    <h4 className="text-lg font-bold text-foreground leading-snug hover:text-primary transition-colors line-clamp-2">
                      <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                    </h4>
                    <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </CardContent>
                </div>

                <div className="p-6 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground bg-muted/[0.01]">
                  <div className="flex items-center gap-1">
                    <User size={14} className="text-primary" />
                    <span>{post.author?.name || "Admin"}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Calendar size={14} className="text-primary" />
                      {formatDate(post.published_at)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={14} className="text-primary" />
                      {post.reading_time} Min
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
