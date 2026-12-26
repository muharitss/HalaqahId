import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { SEO } from "@/components/custom/seo/SEO";
import { Header } from "@/features/landing/components/Header";
import { Footer } from "@/features/landing/components/Footer";
import { Search, Calendar, User, Clock, ChevronRight, ChevronLeft } from "lucide-react";
import { blogService } from "../api";
import {
  buildPaginationPages,
  formatBlogDate,
  normalizeBlogPage,
} from "../utils/blogUtils";

const POSTS_PER_PAGE = 9;

export default function BlogListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get("search") || "";
  const categoryQuery = searchParams.get("category") || "";
  const tagQuery = searchParams.get("tag") || "";
  const pageQuery = normalizeBlogPage(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState(searchQuery);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  const categoriesQuery = useQuery({
    queryKey: ["blog", "categories"],
    queryFn: () => blogService.getCategories(),
  });

  const tagsQuery = useQuery({
    queryKey: ["blog", "tags"],
    queryFn: () => blogService.getTags(),
  });

  const postsQuery = useQuery({
    queryKey: [
      "blog",
      "posts",
      {
        page: pageQuery,
        search: searchQuery,
        category: categoryQuery,
        tag: tagQuery,
      },
    ],
    queryFn: () =>
      blogService.getPosts({
        page: pageQuery,
        limit: POSTS_PER_PAGE,
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(categoryQuery ? { category: categoryQuery } : {}),
        ...(tagQuery ? { tag: tagQuery } : {}),
      }),
  });

  const categories = categoriesQuery.data?.success ? categoriesQuery.data.data : [];
  const tags = tagsQuery.data?.success ? tagsQuery.data.data : [];
  const posts = postsQuery.data?.success ? postsQuery.data.data.posts : [];
  const total = postsQuery.data?.success ? postsQuery.data.data.total : 0;

  const updateParams = (mutate: (next: URLSearchParams) => void) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      mutate(next);
      return next;
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    updateParams((next) => {
      if (trimmed) {
        next.set("search", trimmed);
      } else {
        next.delete("search");
      }
      next.set("page", "1");
    });
  };

  const handleCategorySelect = (slug: string) => {
    updateParams((next) => {
      if (slug) {
        next.set("category", slug);
      } else {
        next.delete("category");
      }
      next.delete("tag");
      next.set("page", "1");
    });
  };

  const handleTagSelect = (slug: string) => {
    updateParams((next) => {
      if (slug) {
        next.set("tag", slug);
      } else {
        next.delete("tag");
      }
      next.delete("category");
      next.set("page", "1");
    });
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    updateParams((next) => {
      next.set("page", newPage.toString());
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const totalPages = Math.ceil(total / POSTS_PER_PAGE);
  const paginationPages = buildPaginationPages(pageQuery, totalPages, 5);

  return (
    <div className="flex flex-col min-h-screen text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-950">
      <SEO
        title="Blog & Wawasan Tahfidz Quran"
        description="Temukan wawasan terbaru, panduan praktis pengelolaan halaqah, dan artikel inspiratif tentang pembelajaran tahfidz Al-Quran."
        keywords="blog tahfidz, tips mengajar quran, halaqah id blog"
      />

      <Header />

      <main className="flex-1 py-12 text-left">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 font-bold">
            <Link to="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <ChevronRight size={14} />
            <span className="text-slate-600 dark:text-slate-300">Blog</span>
          </div>

          {/* Heading */}
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white">
              Blog & Artikel Halaqah ID
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base max-w-2xl leading-relaxed">
              Kumpulan panduan, ulasan teknologi, dan tips asatidz untuk meningkatkan standar dan efisiensi program tahfidzul Quran lembaga Anda.
            </p>
          </div>

          {/* Search and Filters */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
            {/* Left sidebar filters */}
            <div className="lg:col-span-3 space-y-6">
              {/* Search form */}
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari artikel..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:border-primary transition-colors"
                />
                <Search size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
              </form>

              {/* Categories */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider">
                  Kategori
                </h4>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleCategorySelect("")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold text-left transition-all ${
                      !categoryQuery && !tagQuery
                        ? "bg-primary text-white"
                        : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    Semua Kategori
                  </button>
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.id_category}
                      onClick={() => handleCategorySelect(cat.slug)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold text-left transition-all ${
                        categoryQuery === cat.slug
                          ? "bg-primary text-white"
                          : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wider">
                  Tag Populer
                </h4>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <button
                      type="button"
                      key={tag.id_tag}
                      onClick={() => handleTagSelect(tag.slug)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        tagQuery === tag.slug
                          ? "bg-primary text-white"
                          : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800/50"
                      }`}
                    >
                      #{tag.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right main posts area */}
            <div className="lg:col-span-9">
              {postsQuery.isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={i}
                      className="animate-pulse bg-slate-50 dark:bg-slate-900 border rounded-2xl h-80"
                    />
                  ))}
                </div>
              ) : postsQuery.isError ? (
                <div className="py-20 text-center border border-dashed border-red-200 dark:border-red-900/50 rounded-3xl space-y-4">
                  <p className="text-slate-700 dark:text-slate-200 font-bold text-lg">
                    Gagal memuat daftar artikel
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Terjadi gangguan koneksi ke server. Silakan coba beberapa saat lagi.
                  </p>
                  <button
                    type="button"
                    onClick={() => postsQuery.refetch()}
                    className="px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors"
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : posts.length === 0 ? (
                <div className="py-20 text-center border border-dashed rounded-3xl space-y-4">
                  <p className="text-slate-400 font-bold text-lg">
                    Tidak ada artikel ditemukan
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pageQuery > 1 && total > 0
                      ? "Halaman yang Anda buka melebihi jumlah halaman yang tersedia."
                      : "Coba ganti filter pencarian atau kategori Anda."}
                  </p>
                  {pageQuery > 1 && total > 0 && (
                    <button
                      type="button"
                      onClick={() => handlePageChange(1)}
                      className="px-5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary/90 transition-colors"
                    >
                      Kembali ke halaman 1
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Posts Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {posts.map((post) => (
                      <div
                        key={post.id_post}
                        className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300"
                      >
                        <div>
                          {post.thumbnail && (
                            <img
                              src={post.thumbnail}
                              alt={post.title}
                              className="w-full h-44 object-cover"
                            />
                          )}
                          <div className="p-5 space-y-3">
                            {post.category && (
                              <span className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-black uppercase rounded-md">
                                {post.category.name}
                              </span>
                            )}
                            <h3 className="text-base font-black text-slate-900 dark:text-white leading-snug line-clamp-2 hover:text-primary transition-colors">
                              <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm line-clamp-3 leading-relaxed">
                              {post.excerpt}
                            </p>
                          </div>
                        </div>

                        <div className="p-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-bold">
                          <div className="flex items-center gap-1.5 truncate max-w-[120px]">
                            <User size={12} />
                            <span className="truncate">{post.author?.name || "Admin"}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              {formatBlogDate(post.published_at)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock size={12} />
                              {post.reading_time} Min
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Windowed Pagination */}
                  {totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-6">
                      <button
                        type="button"
                        onClick={() => handlePageChange(pageQuery - 1)}
                        disabled={pageQuery <= 1}
                        aria-label="Halaman sebelumnya"
                        className="w-10 h-10 rounded-xl text-sm font-bold flex items-center justify-center bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      {paginationPages.map((pageNum) => {
                        const isCurrent = pageNum === pageQuery;
                        return (
                          <button
                            type="button"
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            aria-current={isCurrent ? "page" : undefined}
                            className={`w-10 h-10 rounded-xl text-sm font-bold transition-all ${
                              isCurrent
                                ? "bg-primary text-white shadow-md shadow-primary/20"
                                : "bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => handlePageChange(pageQuery + 1)}
                        disabled={pageQuery >= totalPages}
                        aria-label="Halaman berikutnya"
                        className="w-10 h-10 rounded-xl text-sm font-bold flex items-center justify-center bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
