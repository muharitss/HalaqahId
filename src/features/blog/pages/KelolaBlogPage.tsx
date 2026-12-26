import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Plus, Tag as TagIcon, FolderOpen, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  blogService,
  type BlogAdminPostDetail,
  type BlogCategoryPayload,
  type BlogPostPayload,
  type BlogTagPayload,
} from "../api";
import { BlogPostsTable } from "../components/BlogPostsTable";
import { BlogCategoriesManager } from "../components/BlogCategoriesManager";
import { BlogTagsManager } from "../components/BlogTagsManager";
import { BlogPostEditor } from "../components/BlogPostEditor";

const ADMIN_POSTS_LIMIT = 20;

const getApiErrorMessage = (err: unknown, fallback: string): string => {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { message?: string } } }).response?.data
      ?.message;
    if (message) return message;
  }
  return fallback;
};

export default function KelolaBlogPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"posts" | "categories" | "tags" | "editor">(
    "posts"
  );
  const [page, setPage] = useState(1);
  const [editingPost, setEditingPost] = useState<BlogAdminPostDetail | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<number | null>(null);
  const [busyPostId, setBusyPostId] = useState<number | null>(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
  const [deletingTagId, setDeletingTagId] = useState<number | null>(null);

  const invalidateBlogQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["blog"] }),
      queryClient.invalidateQueries({ queryKey: ["landing-blog-preview"] }),
    ]);
  };

  const postsQuery = useQuery({
    queryKey: ["blog", "admin", "posts", { page, limit: ADMIN_POSTS_LIMIT }],
    queryFn: () => blogService.getAdminPosts({ page, limit: ADMIN_POSTS_LIMIT }),
  });

  useEffect(() => {
    const totalPages = postsQuery.data?.pagination?.totalPages;
    if (typeof totalPages === "number") {
      const maxPage = Math.max(1, totalPages);
      if (page > maxPage) {
        setPage(maxPage);
      }
    }
  }, [postsQuery.data?.pagination?.totalPages, page]);

  const categoriesQuery = useQuery({
    queryKey: ["blog", "categories"],
    queryFn: () => blogService.getCategories(),
  });

  const tagsQuery = useQuery({
    queryKey: ["blog", "tags"],
    queryFn: () => blogService.getTags(),
  });

  const savePostMutation = useMutation({
    mutationFn: async (payload: BlogPostPayload) => {
      if (editingPost) {
        return blogService.updateAdminPost(editingPost.id_post, payload);
      }
      return blogService.createAdminPost(payload);
    },
    onSuccess: async () => {
      toast.success(
        editingPost ? "Artikel berhasil diperbarui!" : "Artikel baru berhasil dibuat!"
      );
      await invalidateBlogQueries();
      setEditingPost(null);
      setActiveTab("posts");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal menyimpan artikel"));
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: ({ id, permanent }: { id: number; permanent: boolean }) =>
      blogService.deleteAdminPost(id, permanent),
    onMutate: ({ id }) => setBusyPostId(id),
    onSuccess: async (_res, { permanent }) => {
      toast.success(
        permanent
          ? "Artikel berhasil dihapus permanen"
          : "Artikel dipindahkan ke Tempat Sampah"
      );
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal menghapus artikel"));
    },
    onSettled: () => setBusyPostId(null),
  });

  const restorePostMutation = useMutation({
    mutationFn: (id: number) => blogService.restoreAdminPost(id),
    onMutate: (id) => setBusyPostId(id),
    onSuccess: async () => {
      toast.success("Artikel berhasil dipulihkan");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal memulihkan artikel"));
    },
    onSettled: () => setBusyPostId(null),
  });

  const createCategoryMutation = useMutation({
    mutationFn: (payload: BlogCategoryPayload) => blogService.createAdminCategory(payload),
    onSuccess: async () => {
      toast.success("Kategori baru berhasil ditambahkan!");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal menyimpan kategori"));
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: BlogCategoryPayload }) =>
      blogService.updateAdminCategory(id, payload),
    onSuccess: async () => {
      toast.success("Kategori berhasil diperbarui!");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal memperbarui kategori"));
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: (id: number) => blogService.deleteAdminCategory(id),
    onMutate: (id) => setDeletingCategoryId(id),
    onSuccess: async () => {
      toast.success("Kategori berhasil dihapus");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal menghapus kategori"));
    },
    onSettled: () => setDeletingCategoryId(null),
  });

  const createTagMutation = useMutation({
    mutationFn: (payload: BlogTagPayload) => blogService.createAdminTag(payload),
    onSuccess: async () => {
      toast.success("Tag baru berhasil ditambahkan!");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal menyimpan tag"));
    },
  });

  const updateTagMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: BlogTagPayload }) =>
      blogService.updateAdminTag(id, payload),
    onSuccess: async () => {
      toast.success("Tag berhasil diperbarui!");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal memperbarui tag"));
    },
  });

  const deleteTagMutation = useMutation({
    mutationFn: (id: number) => blogService.deleteAdminTag(id),
    onMutate: (id) => setDeletingTagId(id),
    onSuccess: async () => {
      toast.success("Tag berhasil dihapus");
      await invalidateBlogQueries();
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Gagal menghapus tag"));
    },
    onSettled: () => setDeletingTagId(null),
  });

  const handleOpenNewPost = () => {
    setEditingPost(null);
    setActiveTab("editor");
  };

  const handleOpenEditPost = async (id: number) => {
    setLoadingEditId(id);
    try {
      const res = await blogService.getAdminPostById(id);
      if (res.success && res.data) {
        setEditingPost(res.data);
        setActiveTab("editor");
      } else {
        toast.error("Gagal memuat detail artikel");
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Gagal memuat detail artikel"));
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleMoveToTrash = (id: number) => {
    if (!confirm("Pindahkan artikel ini ke Tempat Sampah?")) return;
    deletePostMutation.mutate({ id, permanent: false });
  };

  const handleDeletePermanent = (id: number) => {
    if (
      !confirm(
        "Hapus artikel ini secara PERMANEN? Data tidak dapat dipulihkan setelah dihapus."
      )
    ) {
      return;
    }
    deletePostMutation.mutate({ id, permanent: true });
  };

  const handleRestorePost = (id: number) => {
    restorePostMutation.mutate(id);
  };

  const handleDeleteCategory = (id: number) => {
    if (!confirm("Hapus kategori ini? Artikel terkait akan dilepas dari kategori ini.")) {
      return;
    }
    deleteCategoryMutation.mutate(id);
  };

  const handleDeleteTag = (id: number) => {
    if (!confirm("Hapus tag ini?")) return;
    deleteTagMutation.mutate(id);
  };

  const posts = postsQuery.data?.success ? postsQuery.data.data : [];
  const categories = categoriesQuery.data?.success ? categoriesQuery.data.data : [];
  const tags = tagsQuery.data?.success ? tagsQuery.data.data : [];

  return (
    <div className="w-full space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => navigate("/superadmin")}
            className="rounded-full h-9 w-9 shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground mb-0">
              Content Management &amp; Blog
            </h3>
            <p className="text-sm text-muted-foreground mt-1 mb-0">
              Buat artikel promosi, tips tahfidz, kelola kategori, tag, dan optimasi metadata SEO.
            </p>
          </div>
        </div>

        {activeTab !== "editor" && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleOpenNewPost}
              size="sm"
              className="flex items-center gap-2 shadow-sm"
            >
              <Plus size={16} />
              <span>Tulis Artikel Baru</span>
            </Button>
          </div>
        )}
      </div>

      {activeTab !== "editor" && (
        <div className="flex gap-2 bg-muted/30 p-1 rounded-xl w-fit">
          <Button
            type="button"
            variant={activeTab === "posts" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("posts")}
            className="rounded-lg text-xs font-bold"
          >
            <FileText size={14} className="mr-1.5" />
            Daftar Artikel
          </Button>
          <Button
            type="button"
            variant={activeTab === "categories" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("categories")}
            className="rounded-lg text-xs font-bold"
          >
            <FolderOpen size={14} className="mr-1.5" />
            Kategori
          </Button>
          <Button
            type="button"
            variant={activeTab === "tags" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("tags")}
            className="rounded-lg text-xs font-bold"
          >
            <TagIcon size={14} className="mr-1.5" />
            Tag
          </Button>
        </div>
      )}

      {activeTab === "posts" && (
        <BlogPostsTable
          posts={posts}
          pagination={postsQuery.data?.pagination}
          isLoading={postsQuery.isLoading}
          isError={postsQuery.isError}
          onRetry={() => postsQuery.refetch()}
          onPageChange={(nextPage) => setPage(nextPage)}
          onEdit={handleOpenEditPost}
          onMoveToTrash={handleMoveToTrash}
          onRestore={handleRestorePost}
          onDeletePermanent={handleDeletePermanent}
          busyPostId={busyPostId}
          loadingEditId={loadingEditId}
        />
      )}

      {activeTab === "categories" && (
        <BlogCategoriesManager
          categories={categories}
          isSaving={createCategoryMutation.isPending || updateCategoryMutation.isPending}
          deletingId={deletingCategoryId}
          onCreate={async (payload) => {
            await createCategoryMutation.mutateAsync(payload);
          }}
          onUpdate={async (id, payload) => {
            await updateCategoryMutation.mutateAsync({ id, payload });
          }}
          onDelete={handleDeleteCategory}
        />
      )}

      {activeTab === "tags" && (
        <BlogTagsManager
          tags={tags}
          isSaving={createTagMutation.isPending || updateTagMutation.isPending}
          deletingId={deletingTagId}
          onCreate={async (payload) => {
            await createTagMutation.mutateAsync(payload);
          }}
          onUpdate={async (id, payload) => {
            await updateTagMutation.mutateAsync({ id, payload });
          }}
          onDelete={handleDeleteTag}
        />
      )}

      {activeTab === "editor" && (
        <BlogPostEditor
          initialPost={editingPost}
          categories={categories}
          tags={tags}
          isSaving={savePostMutation.isPending}
          onCancel={() => {
            setEditingPost(null);
            setActiveTab("posts");
          }}
          onSubmit={async (payload) => {
            await savePostMutation.mutateAsync(payload);
          }}
        />
      )}
    </div>
  );
}
