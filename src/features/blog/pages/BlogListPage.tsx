import { Link } from "react-router-dom";
import { SEO } from "@/components/custom/seo/SEO";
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
import { cn } from "@/lib/utils";
import { BlogArticleCard } from "../components/public/BlogArticleCard";
import { BlogCtaBanner } from "../components/public/BlogCtaBanner";
import { BlogFeaturedStory } from "../components/public/BlogFeaturedStory";
import { BlogFilterToolbar } from "../components/public/BlogFilterToolbar";
import { BlogPagination } from "../components/public/BlogPagination";
import { useBlogListPage } from "../hooks/useBlogListPage";

function BlogListSkeleton() {
  return (
    <div className="space-y-12" aria-label="Memuat artikel">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <Skeleton className="aspect-[16/10] w-full rounded-2xl lg:col-span-7" />
        <div className="space-y-4 lg:col-span-5">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-4/5 rounded-lg" />
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-5/6 rounded" />
          <div className="flex items-center gap-2 pt-2">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-4 w-40 rounded" />
          </div>
        </div>
      </div>

      <Separator className="bg-border/80" />

      <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="space-y-4">
            <Skeleton className="aspect-[16/10] w-full rounded-xl" />
            <Skeleton className="h-3.5 w-36 rounded" />
            <Skeleton className="h-6 w-full rounded" />
            <Skeleton className="h-4 w-5/6 rounded" />
            <div className="flex items-center gap-2 pt-1">
              <Skeleton className="size-6 rounded-full" />
              <Skeleton className="h-3.5 w-28 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BlogListPage() {
  const {
    searchQuery,
    categoryQuery,
    tagQuery,
    pageQuery,
    searchInput,
    setSearchInput,
    hasActiveFilter,
    categories,
    tags,
    posts,
    featuredPost,
    gridPosts,
    total,
    totalPages,
    paginationPages,
    rangeStart,
    rangeEnd,
    postsQuery,
    handleSearchSubmit,
    handleClearSearch,
    handleCategorySelect,
    handleTagSelect,
    handleResetFilters,
    handlePageChange,
  } = useBlogListPage();

  const sectionHeading = hasActiveFilter ? "Hasil Pencarian" : "Artikel Terbaru";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground font-sans">
      <SEO
        title="Blog & Wawasan Tahfidz Quran"
        description="Temukan wawasan terbaru, panduan praktis pengelolaan halaqah, dan artikel inspiratif tentang pembelajaran tahfidz Al-Quran."
        keywords="blog tahfidz, tips mengajar quran, halaqah id blog"
      />

      <Header />

      <main className="flex-1 text-left">
        <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <Breadcrumb>
              <BreadcrumbList className="text-xs font-medium text-[#5E685C] dark:text-muted-foreground">
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/">Beranda</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="text-[#141A14] dark:text-foreground">
                    Blog
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <p className="mt-0 pt-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#3B6806] dark:text-primary">
              Jurnal Halaqah
            </p>
            <h1 className="font-display text-3xl font-semibold leading-[1.18] tracking-tight text-[#141A14] dark:text-foreground sm:text-[40px]">
              Wawasan & Panduan Pengelolaan Tahfidz
            </h1>
            <p className="mt-0 text-base leading-relaxed text-[#5E685C] dark:text-muted-foreground sm:text-lg">
              Panduan praktis, metode pembelajaran, dan ulasan teknologi untuk membantu lembaga membangun program tahfidz yang terukur dan tenang.
            </p>
          </div>

          <BlogFilterToolbar
            categories={categories}
            categoryQuery={categoryQuery}
            tagQuery={tagQuery}
            searchQuery={searchQuery}
            searchInput={searchInput}
            onSearchInputChange={setSearchInput}
            onSearchSubmit={handleSearchSubmit}
            onClearSearch={handleClearSearch}
            onCategorySelect={handleCategorySelect}
            onResetFilters={handleResetFilters}
          />

          {postsQuery.isLoading ? (
            <BlogListSkeleton />
          ) : postsQuery.isError ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-destructive/40 bg-[#F7F9F5] px-6 py-16 text-center dark:bg-muted/20">
              <p className="mt-0 font-display text-lg font-semibold text-[#141A14] dark:text-foreground">
                Gagal memuat daftar artikel
              </p>
              <p className="mt-0 max-w-md text-sm text-[#5E685C] dark:text-muted-foreground">
                Terjadi gangguan koneksi ke server. Silakan coba beberapa saat lagi.
              </p>
              <Button
                type="button"
                onClick={() => postsQuery.refetch()}
                className="mt-2 bg-[#4A7F0A] text-white shadow-none hover:bg-[#3F6D08] dark:bg-primary dark:text-primary-foreground"
              >
                Coba Lagi
              </Button>
            </div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-[#F7F9F5] px-6 py-16 text-center dark:bg-muted/20">
              <p className="mt-0 font-display text-lg font-semibold text-[#141A14] dark:text-foreground">
                Tidak ada artikel ditemukan
              </p>
              <p className="mt-0 max-w-md text-sm text-[#5E685C] dark:text-muted-foreground">
                {pageQuery > 1 && total > 0
                  ? "Halaman yang Anda buka melebihi jumlah halaman yang tersedia."
                  : "Coba ubah kata kunci pencarian atau pilih kategori lain."}
              </p>
              {pageQuery > 1 && total > 0 ? (
                <Button
                  type="button"
                  onClick={() => handlePageChange(1)}
                  className="mt-2 bg-[#4A7F0A] text-white shadow-none hover:bg-[#3F6D08] dark:bg-primary dark:text-primary-foreground"
                >
                  Kembali ke halaman 1
                </Button>
              ) : hasActiveFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="mt-2 border-border/80 bg-background shadow-none"
                >
                  Reset filter
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="space-y-12">
              {featuredPost && (
                <>
                  <BlogFeaturedStory post={featuredPost} />
                  <Separator className="bg-border/80" />
                </>
              )}

              {gridPosts.length > 0 && (
                <section aria-label={sectionHeading} className="space-y-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold tracking-tight text-[#141A14] dark:text-foreground sm:text-[28px]">
                      {sectionHeading}
                    </h2>
                    {total > 0 && (
                      <p className="mt-0 text-xs font-medium text-[#5E685C] dark:text-muted-foreground">
                        Menampilkan {rangeStart}–{rangeEnd} dari {total} artikel
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    {gridPosts.map((post) => (
                      <BlogArticleCard key={post.id_post} post={post} />
                    ))}
                  </div>
                </section>
              )}

              {tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span className="mr-1 text-xs font-semibold text-[#5E685C] dark:text-muted-foreground">
                    Topik populer
                  </span>
                  {tags.map((tag) => {
                    const isActive = tagQuery === tag.slug;
                    return (
                      <Button
                        key={tag.id_tag}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleTagSelect(tag.slug)}
                        className={cn(
                          "h-8 rounded-full px-3 text-xs font-medium shadow-none",
                          isActive
                            ? "border-transparent bg-[#141A14] text-white hover:bg-[#141A14]/90 hover:text-white dark:bg-foreground dark:text-background"
                            : "border-border/80 bg-[#F7F9F5] text-[#3D453C] hover:bg-[#ECF4E3] hover:text-[#3B6806] dark:bg-muted/30 dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground"
                        )}
                      >
                        #{tag.name}
                      </Button>
                    );
                  })}
                </div>
              )}

              <BlogPagination
                currentPage={pageQuery}
                totalPages={totalPages}
                pages={paginationPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}

          <BlogCtaBanner />
        </div>
      </main>

      <Footer />
    </div>
  );
}
