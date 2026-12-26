import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Eye, Link2 } from "lucide-react";
import { SEO } from "@/components/custom/seo/SEO";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Header } from "@/features/landing/components/Header";
import { Footer } from "@/features/landing/components/Footer";
import { BlogAuthorAvatar } from "../components/public/BlogAuthorAvatar";
import { BlogCoverImage } from "../components/public/BlogCoverImage";
import { BlogDetailRelated } from "../components/public/BlogDetailRelated";
import { BlogDetailShareBar } from "../components/public/BlogDetailShareBar";
import {
  BlogDetailTocDesktop,
  BlogDetailTocMobile,
} from "../components/public/BlogDetailToc";
import { useBlogDetailPage } from "../hooks/useBlogDetailPage";
import { formatBlogDate } from "../utils/blogUtils";

function BlogDetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[760px] space-y-5">
        <Skeleton className="h-4 w-48 rounded" />
        <Skeleton className="h-6 w-32 rounded-full" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-4/5 rounded-lg" />
        <Skeleton className="h-5 w-full rounded" />
        <Separator className="bg-border/80" />
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-3 w-44 rounded" />
            </div>
          </div>
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
      </div>

      <Skeleton className="mx-auto aspect-[16/9] max-w-[1000px] rounded-2xl" />

      <div className="mx-auto grid max-w-[1080px] grid-cols-1 gap-12 lg:grid-cols-[minmax(0,720px)_280px] lg:gap-20">
        <div className="space-y-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton
              key={idx}
              className={`h-4 rounded ${idx % 3 === 2 ? "w-4/5" : "w-full"}`}
            />
          ))}
        </div>
        <div className="hidden space-y-4 lg:block">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-28 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function BlogDetailPage() {
  const {
    postQuery,
    isNotFound,
    parsedHtml,
    toc,
    activeHeadingId,
    copied,
    scrollToHeading,
    shareLink,
  } = useBlogDetailPage();

  if (postQuery.isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground font-sans">
        <Header />
        <main className="flex-1">
          <BlogDetailSkeleton />
        </main>
        <Footer />
      </div>
    );
  }

  if (isNotFound) return null;

  if (postQuery.isError || !postQuery.data?.data?.post) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground font-sans">
        <Header />
        <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-20 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#141A14] dark:text-foreground">
            Gagal memuat artikel
          </h1>
          <p className="mt-0 max-w-md text-sm text-[#5E685C] dark:text-muted-foreground">
            Terjadi gangguan saat mengambil artikel dari server. Silakan coba lagi beberapa saat.
          </p>
          <div className="flex items-center gap-3 pt-2">
            <Button
              type="button"
              onClick={() => postQuery.refetch()}
              className="bg-[#4A7F0A] text-white shadow-none hover:bg-[#3F6D08] dark:bg-primary dark:text-primary-foreground"
            >
              Coba Lagi
            </Button>
            <Button asChild variant="outline" className="border-border/80 shadow-none">
              <Link to="/blog">Kembali ke Blog</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const { post, related, prevNext } = postQuery.data.data;
  const authorName = post.author?.name || "Admin";
  const publishedDate = formatBlogDate(post.published_at, "long");

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    image: [
      post.thumbnail || post.og_image || "https://halaqah-id.vercel.app/og-image-default.png",
    ],
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at || post.published_at || undefined,
    author: {
      "@type": "Person",
      name: authorName,
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground font-sans">
      <SEO
        title={post.meta_title || post.title}
        description={post.meta_description || post.excerpt || undefined}
        keywords={post.meta_keywords || undefined}
        canonical={post.canonical_url || undefined}
        ogType="article"
        ogTitle={post.title}
        ogDescription={post.meta_description || post.excerpt || undefined}
        ogImage={post.og_image || post.thumbnail || undefined}
        jsonLd={articleSchema}
      />

      <Header />

      <main className="flex-1 text-left">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-12 lg:px-8">
          <header className="mx-auto max-w-[760px] space-y-5">
            <Breadcrumb>
              <BreadcrumbList className="text-xs font-medium text-[#5E685C] dark:text-muted-foreground">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/">Beranda</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/blog">Blog</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {post.category && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild>
                        <Link to={`/blog?category=${encodeURIComponent(post.category.slug)}`}>
                          {post.category.name}
                        </Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  </>
                )}
                <BreadcrumbSeparator className="hidden sm:inline-flex" />
                <BreadcrumbItem className="hidden sm:inline-flex">
                  <BreadcrumbPage className="max-w-[200px] truncate text-[#141A14] dark:text-foreground">
                    {post.title}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            {post.category && (
              <div>
                <Badge
                  asChild
                  className="border-0 bg-[#ECF4E3] px-3 py-1 text-xs font-semibold text-[#3B6806] hover:bg-[#E1EED3] dark:bg-primary/15 dark:text-primary"
                >
                  <Link to={`/blog?category=${encodeURIComponent(post.category.slug)}`}>
                    {post.category.name}
                  </Link>
                </Badge>
              </div>
            )}

            <h1 className="font-display text-3xl font-semibold leading-[1.18] tracking-tight text-[#141A14] dark:text-foreground sm:text-[40px]">
              {post.title}
            </h1>

            {post.excerpt && (
              <p className="mt-0 text-base leading-relaxed text-[#5E685C] dark:text-muted-foreground sm:text-lg">
                {post.excerpt}
              </p>
            )}

            <Separator className="bg-border/80" />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <BlogAuthorAvatar name={authorName} size="lg" />
                <div className="space-y-0.5">
                  <p className="mt-0 text-[15px] font-semibold leading-tight text-[#141A14] dark:text-foreground">
                    {authorName}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5E685C] dark:text-muted-foreground">
                    {publishedDate && <span>{publishedDate}</span>}
                    {publishedDate && <span>•</span>}
                    <span>{post.reading_time} menit baca</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="size-3.5" aria-hidden="true" />
                      {post.view_count} dilihat
                    </span>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => shareLink("copy")}
                className="h-8 gap-1.5 rounded-lg border-border/80 bg-background px-3 text-xs font-medium text-[#3D453C] shadow-none hover:bg-[#F7F9F5] dark:text-foreground/85 dark:hover:bg-muted/40"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-[#3B6806] dark:text-primary" />
                    <span>Tautan disalin</span>
                  </>
                ) : (
                  <>
                    <Link2 className="size-3.5" />
                    <span>Salin tautan</span>
                  </>
                )}
              </Button>
            </div>
          </header>

          {post.thumbnail && (
            <figure className="mx-auto mt-8 max-w-[1000px] sm:mt-10">
              <BlogCoverImage
                src={post.thumbnail}
                alt={post.title}
                radius="2xl"
                priority
                className="aspect-[16/9]"
              />
            </figure>
          )}

          <div className="mx-auto mt-10 grid max-w-[1080px] grid-cols-1 items-start gap-12 sm:mt-12 lg:grid-cols-[minmax(0,720px)_280px] lg:gap-20">
            <article className="min-w-0 space-y-8">
              <div className="lg:hidden">
                <BlogDetailTocMobile
                  toc={toc}
                  activeId={activeHeadingId}
                  onSelect={scrollToHeading}
                />
              </div>

              <div
                className="prose prose-slate dark:prose-invert max-w-none
                  prose-headings:font-display prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-[#141A14] dark:prose-headings:text-foreground
                  prose-h2:mt-10 prose-h2:mb-4 prose-h2:scroll-mt-24 prose-h2:text-2xl sm:prose-h2:text-[28px] prose-h2:leading-[1.28]
                  prose-h3:mt-8 prose-h3:mb-3 prose-h3:text-xl
                  prose-p:mt-0 prose-p:mb-5 prose-p:text-[15px] sm:prose-p:text-base prose-p:leading-[1.75] prose-p:text-[#3D453C] dark:prose-p:text-foreground/85
                  prose-li:text-[15px] sm:prose-li:text-base prose-li:leading-[1.7] prose-li:text-[#3D453C] dark:prose-li:text-foreground/85 prose-li:marker:text-[#60A50E]
                  prose-a:font-medium prose-a:text-[#3B6806] prose-a:underline-offset-4 hover:prose-a:text-[#2F5405] dark:prose-a:text-primary
                  prose-blockquote:not-italic prose-blockquote:rounded-r-xl prose-blockquote:border-l-[3px] prose-blockquote:border-[#60A50E] prose-blockquote:bg-[#F7F9F5] prose-blockquote:px-6 prose-blockquote:py-4 prose-blockquote:text-[#141A14] dark:prose-blockquote:bg-muted/30 dark:prose-blockquote:text-foreground
                  prose-code:rounded prose-code:bg-[#ECF4E3]/70 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-xs prose-code:font-medium prose-code:text-[#3B6806] dark:prose-code:bg-primary/15 dark:prose-code:text-primary
                  prose-img:rounded-xl prose-img:border prose-img:border-border/80
                  prose-table:w-full prose-table:border-collapse prose-table:my-6
                  prose-th:border prose-th:border-border prose-th:bg-[#F7F9F5] dark:prose-th:bg-muted/30 prose-th:p-3 prose-th:text-xs prose-th:font-semibold
                  prose-td:border prose-td:border-border prose-td:p-3 prose-td:text-xs
                "
                dangerouslySetInnerHTML={{ __html: parsedHtml }}
              />

              <BlogDetailShareBar
                tags={post.tags}
                copied={copied}
                onShare={shareLink}
              />

              {(prevNext.prev || prevNext.next) && (
                <nav
                  aria-label="Navigasi artikel"
                  className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2"
                >
                  {prevNext.prev ? (
                    <Link
                      to={`/blog/${prevNext.prev.slug}`}
                      className="group flex flex-col gap-2 rounded-xl border border-border/80 bg-background p-5 text-left transition-colors hover:border-[#4A7F0A]/50 hover:bg-[#F7F9F5]/60 dark:hover:bg-muted/20"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E685C] transition-colors group-hover:text-[#3B6806] dark:text-muted-foreground dark:group-hover:text-primary">
                        <ArrowLeft className="size-3.5" />
                        Artikel Sebelumnya
                      </span>
                      <span className="font-display text-[15px] font-semibold leading-snug text-[#141A14] dark:text-foreground line-clamp-2">
                        {prevNext.prev.title}
                      </span>
                    </Link>
                  ) : (
                    <div className="hidden sm:block" />
                  )}

                  {prevNext.next && (
                    <Link
                      to={`/blog/${prevNext.next.slug}`}
                      className="group flex flex-col gap-2 rounded-xl border border-border/80 bg-background p-5 text-left transition-colors hover:border-[#4A7F0A]/50 hover:bg-[#F7F9F5]/60 dark:hover:bg-muted/20 sm:text-right"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E685C] transition-colors group-hover:text-[#3B6806] dark:text-muted-foreground dark:group-hover:text-primary sm:justify-end">
                        Artikel Selanjutnya
                        <ArrowRight className="size-3.5" />
                      </span>
                      <span className="font-display text-[15px] font-semibold leading-snug text-[#141A14] dark:text-foreground line-clamp-2">
                        {prevNext.next.title}
                      </span>
                    </Link>
                  )}
                </nav>
              )}
            </article>

            <aside className="hidden lg:block">
              <BlogDetailTocDesktop
                toc={toc}
                activeId={activeHeadingId}
                onSelect={scrollToHeading}
              />
            </aside>
          </div>
        </div>

        <BlogDetailRelated related={related} />
      </main>

      <Footer />
    </div>
  );
}
