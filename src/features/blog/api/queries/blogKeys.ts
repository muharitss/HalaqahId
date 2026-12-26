export interface BlogPostsQueryFilters {
  page: number;
  limit: number;
  search?: string;
  category?: string;
  tag?: string;
}

export const blogKeys = {
  all: ["blog"] as const,
  categories: () => [...blogKeys.all, "categories"] as const,
  tags: () => [...blogKeys.all, "tags"] as const,
  posts: (filters: BlogPostsQueryFilters) =>
    [...blogKeys.all, "posts", filters] as const,
  detail: (slug?: string) => [...blogKeys.all, "post", slug ?? ""] as const,
};
