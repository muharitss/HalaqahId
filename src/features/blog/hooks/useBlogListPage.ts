import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  useBlogCategoriesQuery,
  useBlogPostsQuery,
  useBlogTagsQuery,
} from "../api";
import {
  buildPaginationPages,
  normalizeBlogPage,
  splitFeaturedPost,
} from "../utils/blogUtils";

export const BLOG_POSTS_PER_PAGE = 9;

export function useBlogListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get("search") || "";
  const categoryQuery = searchParams.get("category") || "";
  const tagQuery = searchParams.get("tag") || "";
  const pageQuery = normalizeBlogPage(searchParams.get("page"));

  const [searchInput, setSearchInput] = useState(searchQuery);

  useEffect(() => {
    setSearchInput(searchQuery);
  }, [searchQuery]);

  const categoriesQuery = useBlogCategoriesQuery();
  const tagsQuery = useBlogTagsQuery();
  const postsQuery = useBlogPostsQuery({
    page: pageQuery,
    limit: BLOG_POSTS_PER_PAGE,
    search: searchQuery || undefined,
    category: categoryQuery || undefined,
    tag: tagQuery || undefined,
  });

  const categories = categoriesQuery.data?.success ? categoriesQuery.data.data : [];
  const tags = tagsQuery.data?.success ? tagsQuery.data.data : [];
  const posts = useMemo(
    () => (postsQuery.data?.success ? postsQuery.data.data.posts : []),
    [postsQuery.data]
  );
  const total = postsQuery.data?.success ? postsQuery.data.data.total : 0;

  const hasActiveFilter = Boolean(searchQuery || categoryQuery || tagQuery);

  const { featuredPost, gridPosts } = useMemo(
    () => splitFeaturedPost(posts, { hasActiveFilter, page: pageQuery }),
    [posts, hasActiveFilter, pageQuery]
  );

  const totalPages = Math.ceil(total / BLOG_POSTS_PER_PAGE);
  const paginationPages = useMemo(
    () => buildPaginationPages(pageQuery, totalPages, 5),
    [pageQuery, totalPages]
  );

  const rangeStart = total === 0 ? 0 : (pageQuery - 1) * BLOG_POSTS_PER_PAGE + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(total, (pageQuery - 1) * BLOG_POSTS_PER_PAGE + posts.length);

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

  const handleClearSearch = () => {
    setSearchInput("");
    if (searchQuery) {
      updateParams((next) => {
        next.delete("search");
        next.set("page", "1");
      });
    }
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
      if (slug && tagQuery !== slug) {
        next.set("tag", slug);
      } else {
        next.delete("tag");
      }
      next.delete("category");
      next.set("page", "1");
    });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    updateParams((next) => {
      next.set("page", newPage.toString());
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return {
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
  };
}
