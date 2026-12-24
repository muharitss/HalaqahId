import axiosClient from "@/lib/axiosClient";

export type BlogPostStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface BlogCategory {
  id_category: number;
  name: string;
  slug: string;
  description?: string | null;
}

export interface BlogTag {
  id_tag: number;
  name: string;
  slug: string;
}

export interface BlogPostSummary {
  id_post: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  published_at?: string | null;
  reading_time: number;
  thumbnail?: string | null;
  featured?: boolean;
  view_count?: number;
  category?: { id_category?: number; name: string; slug: string } | null;
  author?: { id_user?: number; name: string } | null;
}

export interface BlogAdminPostSummary extends BlogPostSummary {
  status: BlogPostStatus | string;
  created_at: string;
  updated_at?: string | null;
  deleted_at?: string | null;
  tags?: { tag: { id_tag: number; name: string; slug?: string } }[];
}

export interface BlogPostDetail extends BlogPostSummary {
  content: string;
  updated_at?: string | null;
  view_count: number;
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string | null;
  canonical_url?: string | null;
  og_image?: string | null;
  tags?: { tag: { id_tag?: number; name: string; slug: string } }[];
}

export interface BlogAdminPostDetail extends BlogPostDetail {
  status: BlogPostStatus | string;
  created_at: string;
  deleted_at?: string | null;
  tags?: { tag: { id_tag: number; name: string; slug: string } }[];
}

export interface BlogPostPayload {
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  thumbnail?: string;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  canonical_url?: string;
  og_image?: string;
  status: BlogPostStatus;
  featured?: boolean;
  id_category?: number | null;
  tagIds?: number[];
}

export interface BlogCategoryPayload {
  name: string;
  slug: string;
  description?: string;
}

export interface BlogTagPayload {
  name: string;
  slug: string;
}

export interface BlogRelatedPost {
  id_post: number;
  title: string;
  slug: string;
  published_at?: string | null;
  thumbnail?: string | null;
}

export interface BlogPrevNextPost {
  id_post: number;
  title: string;
  slug: string;
}

export interface BlogPostsListData {
  posts: BlogPostSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface BlogPostDetailData {
  post: BlogPostDetail;
  related: BlogRelatedPost[];
  prevNext: {
    prev: BlogPrevNextPost | null;
    next: BlogPrevNextPost | null;
  };
}

export interface BlogPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BlogApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: BlogPaginationMeta;
}

export const blogService = {
  getPosts: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    tag?: string;
  }): Promise<BlogApiResponse<BlogPostsListData>> => {
    const res = await axiosClient.get("/blog/posts", { params });
    return res.data;
  },

  getPostBySlug: async (slug: string): Promise<BlogApiResponse<BlogPostDetailData>> => {
    const res = await axiosClient.get(`/blog/posts/${encodeURIComponent(slug)}`);
    return res.data;
  },

  getCategories: async (): Promise<BlogApiResponse<BlogCategory[]>> => {
    const res = await axiosClient.get("/blog/categories");
    return res.data;
  },

  getTags: async (): Promise<BlogApiResponse<BlogTag[]>> => {
    const res = await axiosClient.get("/blog/tags");
    return res.data;
  },

  getAdminPosts: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: BlogPostStatus;
  }): Promise<BlogApiResponse<BlogAdminPostSummary[]>> => {
    const res = await axiosClient.get("/blog/admin/posts", { params });
    return res.data;
  },

  getAdminPostById: async (id: number): Promise<BlogApiResponse<BlogAdminPostDetail>> => {
    const res = await axiosClient.get(`/blog/admin/posts/${id}`);
    return res.data;
  },

  createAdminPost: async (
    payload: BlogPostPayload
  ): Promise<BlogApiResponse<BlogAdminPostDetail>> => {
    const res = await axiosClient.post("/blog/admin/posts", payload);
    return res.data;
  },

  updateAdminPost: async (
    id: number,
    payload: Partial<BlogPostPayload>
  ): Promise<BlogApiResponse<BlogAdminPostDetail>> => {
    const res = await axiosClient.put(`/blog/admin/posts/${id}`, payload);
    return res.data;
  },

  deleteAdminPost: async (
    id: number,
    permanent = false
  ): Promise<BlogApiResponse<null>> => {
    const res = await axiosClient.delete(`/blog/admin/posts/${id}`, {
      params: permanent ? { permanent: "true" } : undefined,
    });
    return res.data;
  },

  restoreAdminPost: async (id: number): Promise<BlogApiResponse<BlogAdminPostDetail>> => {
    const res = await axiosClient.post(`/blog/admin/posts/${id}/restore`);
    return res.data;
  },

  createAdminCategory: async (
    payload: BlogCategoryPayload
  ): Promise<BlogApiResponse<BlogCategory>> => {
    const res = await axiosClient.post("/blog/admin/categories", payload);
    return res.data;
  },

  updateAdminCategory: async (
    id: number,
    payload: Partial<BlogCategoryPayload>
  ): Promise<BlogApiResponse<BlogCategory>> => {
    const res = await axiosClient.put(`/blog/admin/categories/${id}`, payload);
    return res.data;
  },

  deleteAdminCategory: async (id: number): Promise<BlogApiResponse<null>> => {
    const res = await axiosClient.delete(`/blog/admin/categories/${id}`);
    return res.data;
  },

  createAdminTag: async (
    payload: BlogTagPayload
  ): Promise<BlogApiResponse<BlogTag>> => {
    const res = await axiosClient.post("/blog/admin/tags", payload);
    return res.data;
  },

  updateAdminTag: async (
    id: number,
    payload: Partial<BlogTagPayload>
  ): Promise<BlogApiResponse<BlogTag>> => {
    const res = await axiosClient.put(`/blog/admin/tags/${id}`, payload);
    return res.data;
  },

  deleteAdminTag: async (id: number): Promise<BlogApiResponse<null>> => {
    const res = await axiosClient.delete(`/blog/admin/tags/${id}`);
    return res.data;
  },
};
