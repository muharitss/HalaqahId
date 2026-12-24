import axiosClient from "@/lib/axiosClient";

export interface BlogCategory {
  id_category: number;
  name: string;
  slug: string;
  description?: string;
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

export interface BlogPostDetail extends BlogPostSummary {
  content: string;
  updated_at?: string | null;
  view_count: number;
  meta_title?: string | null;
  meta_description?: string | null;
  meta_keywords?: string | null;
  canonical_url?: string | null;
  og_image?: string | null;
  tags?: { tag: { name: string; slug: string } }[];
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

export interface BlogApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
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

  getAdminPosts: async () => {
    const res = await axiosClient.get("/blog/admin/posts");
    return res.data;
  },

  createAdminPost: async (payload: any) => {
    const res = await axiosClient.post("/blog/admin/posts", payload);
    return res.data;
  },

  updateAdminPost: async (id: number, payload: any) => {
    const res = await axiosClient.put(`/blog/admin/posts/${id}`, payload);
    return res.data;
  },

  deleteAdminPost: async (id: number) => {
    const res = await axiosClient.delete(`/blog/admin/posts/${id}`);
    return res.data;
  },

  restoreAdminPost: async (id: number) => {
    const res = await axiosClient.post(`/blog/admin/posts/${id}/restore`);
    return res.data;
  },

  createAdminCategory: async (payload: { nama: string; slug: string }) => {
    const res = await axiosClient.post("/blog/admin/categories", payload);
    return res.data;
  },

  deleteAdminCategory: async (id: number) => {
    const res = await axiosClient.delete(`/blog/admin/categories/${id}`);
    return res.data;
  },

  createAdminTag: async (payload: { nama: string; slug: string }) => {
    const res = await axiosClient.post("/blog/admin/tags", payload);
    return res.data;
  },

  deleteAdminTag: async (id: number) => {
    const res = await axiosClient.delete(`/blog/admin/tags/${id}`);
    return res.data;
  },
};
