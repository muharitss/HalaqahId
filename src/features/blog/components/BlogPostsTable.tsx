import { Edit2, Trash2, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { BlogAdminPostSummary, BlogPaginationMeta } from "../api";
import { formatBlogDate } from "../utils/blogUtils";

interface BlogPostsTableProps {
  posts: BlogAdminPostSummary[];
  pagination?: BlogPaginationMeta;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onEdit: (id: number) => void;
  onMoveToTrash: (id: number) => void;
  onRestore: (id: number) => void;
  onDeletePermanent: (id: number) => void;
  busyPostId: number | null;
  loadingEditId: number | null;
}

export function BlogPostsTable({
  posts,
  pagination,
  isLoading,
  isError,
  onRetry,
  onPageChange,
  onEdit,
  onMoveToTrash,
  onRestore,
  onDeletePermanent,
  busyPostId,
  loadingEditId,
}: BlogPostsTableProps) {
  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.totalPages ?? 1;
  const total = pagination?.total ?? posts.length;

  return (
    <Card className="border border-primary/5">
      <CardHeader>
        <CardTitle className="text-lg">Semua Artikel Blog</CardTitle>
        <CardDescription>
          Daftar seluruh draft, artikel terbit, dan arsip di sistem ({total} artikel).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="py-8 text-center text-slate-400">Memuat artikel...</div>
        ) : isError ? (
          <div className="py-10 text-center space-y-3 border border-dashed border-red-200 dark:border-red-900/50 rounded-2xl">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              Gagal mengambil daftar artikel dari server.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              Coba Lagi
            </Button>
          </div>
        ) : posts.length === 0 ? (
          <div className="py-12 text-center text-slate-400 border border-dashed rounded-2xl">
            Belum ada artikel. Klik tombol &quot;Tulis Artikel Baru&quot; di atas.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b text-slate-400 font-bold uppercase text-[10px] tracking-wider text-left bg-slate-50 dark:bg-slate-900/50">
                    <th className="p-3">Judul Artikel</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Penulis</th>
                    <th className="p-3">Tanggal Dibuat</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {posts.map((post) => {
                    const isBusy = busyPostId === post.id_post;
                    const isLoadingEdit = loadingEditId === post.id_post;
                    return (
                      <tr
                        key={post.id_post}
                        className={`hover:bg-slate-50/50 dark:hover:bg-slate-900/30 ${
                          post.deleted_at ? "opacity-60 bg-red-50/20" : ""
                        }`}
                      >
                        <td className="p-3 font-bold text-slate-900 dark:text-white max-w-xs truncate">
                          {post.title}
                          {post.featured && (
                            <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 text-[9px] font-black rounded uppercase">
                              Unggulan
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-slate-500">
                          {post.category?.name || <span className="text-slate-300">-</span>}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-black rounded uppercase ${
                              post.status === "PUBLISHED"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                                : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {post.deleted_at ? "TRASH" : post.status}
                          </span>
                        </td>
                        <td className="p-3 text-slate-500 font-medium">
                          {post.author?.name || "-"}
                        </td>
                        <td className="p-3 text-slate-400 text-xs">
                          {formatBlogDate(post.created_at)}
                        </td>
                        <td className="p-3 text-right space-x-1 shrink-0">
                          {post.deleted_at ? (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-emerald-600"
                                disabled={isBusy}
                                onClick={() => onRestore(post.id_post)}
                                title="Pulihkan Artikel"
                              >
                                <RefreshCw size={14} className={isBusy ? "animate-spin" : ""} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-600"
                                disabled={isBusy}
                                onClick={() => onDeletePermanent(post.id_post)}
                                title="Hapus Permanen"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-primary"
                                disabled={isBusy || isLoadingEdit}
                                onClick={() => onEdit(post.id_post)}
                                title="Edit Artikel"
                              >
                                <Edit2 size={14} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-600"
                                disabled={isBusy}
                                onClick={() => onMoveToTrash(post.id_post)}
                                title="Pindahkan ke Tempat Sampah"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t text-xs text-slate-500">
                <span>
                  Halaman {currentPage} dari {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1 || isLoading}
                    onClick={() => onPageChange(currentPage - 1)}
                  >
                    <ChevronLeft size={14} className="mr-1" />
                    Sebelumnya
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages || isLoading}
                    onClick={() => onPageChange(currentPage + 1)}
                  >
                    Berikutnya
                    <ChevronRight size={14} className="ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
