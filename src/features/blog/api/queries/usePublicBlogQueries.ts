import { useQuery } from "@tanstack/react-query";
import { blogService } from "../services/blogService";
import { blogKeys, type BlogPostsQueryFilters } from "./blogKeys";

export const getBlogErrorStatus = (error: unknown): number | undefined => {
  if (error && typeof error === "object" && "response" in error) {
    const response = (error as { response?: { status?: number } }).response;
    return response?.status;
  }
  return undefined;
};

export const useBlogCategoriesQuery = () =>
  useQuery({
    queryKey: blogKeys.categories(),
    queryFn: () => blogService.getCategories(),
  });

export const useBlogTagsQuery = () =>
  useQuery({
    queryKey: blogKeys.tags(),
    queryFn: () => blogService.getTags(),
  });

export const useBlogPostsQuery = (filters: BlogPostsQueryFilters) =>
  useQuery({
    queryKey: blogKeys.posts(filters),
    queryFn: () =>
      blogService.getPosts({
        page: filters.page,
        limit: filters.limit,
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.tag ? { tag: filters.tag } : {}),
      }),
  });

export const useBlogPostDetailQuery = (slug?: string) =>
  useQuery({
    queryKey: blogKeys.detail(slug),
    queryFn: () => blogService.getPostBySlug(slug!),
    enabled: Boolean(slug),
    retry: (failureCount, err) => getBlogErrorStatus(err) !== 404 && failureCount < 1,
  });
