import React, { useState } from "react";
import { Edit2, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BlogCategory, BlogCategoryPayload } from "../api";
import { generateSlug, sanitizeSlugInput } from "../utils/blogUtils";

interface BlogCategoriesManagerProps {
  categories: BlogCategory[];
  isSaving: boolean;
  deletingId: number | null;
  onCreate: (payload: BlogCategoryPayload) => Promise<void>;
  onUpdate: (id: number, payload: BlogCategoryPayload) => Promise<void>;
  onDelete: (id: number) => void;
}

export function BlogCategoriesManager({
  categories,
  isSaving,
  deletingId,
  onCreate,
  onUpdate,
  onDelete,
}: BlogCategoriesManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
  };

  const handleStartEdit = (cat: BlogCategory) => {
    setEditingId(cat.id_category);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = generateSlug(slug || name);
    if (!cleanName || !cleanSlug) return;

    const payload: BlogCategoryPayload = {
      name: cleanName,
      slug: cleanSlug,
      description: description.trim(),
    };

    try {
      if (editingId !== null) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      resetForm();
    } catch {
      // Handled by mutation onError toast
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-4">
        <Card className="border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">
              {editingId !== null ? "Edit Kategori" : "Tambah Kategori"}
            </CardTitle>
            <CardDescription>
              {editingId !== null
                ? "Perbarui nama, slug, atau deskripsi kategori."
                : "Buat kategori blog baru."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div className="space-y-2">
                <Label htmlFor="catName">Nama Kategori</Label>
                <Input
                  id="catName"
                  value={name}
                  onChange={(e) => {
                    const next = e.target.value;
                    setName(next);
                    if (editingId === null) {
                      setSlug(generateSlug(next));
                    }
                  }}
                  placeholder="Contoh: Tips & Trik"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="catSlug">Slug Kategori</Label>
                <Input
                  id="catSlug"
                  value={slug}
                  onChange={(e) => setSlug(sanitizeSlugInput(e.target.value))}
                  onBlur={() => setSlug((prev) => generateSlug(prev))}
                  placeholder="tips-dan-trik"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="catDesc">Deskripsi Kategori</Label>
                <Input
                  id="catDesc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Kumpulan tips bagi asatidz..."
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={isSaving} className="flex-1 font-bold">
                  {isSaving
                    ? "Menyimpan..."
                    : editingId !== null
                    ? "Perbarui Kategori"
                    : "Simpan Kategori"}
                </Button>
                {editingId !== null && (
                  <Button type="button" variant="outline" disabled={isSaving} onClick={resetForm}>
                    Batal
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-8">
        <Card className="border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">Daftar Kategori</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b text-slate-400 font-bold uppercase text-[10px] tracking-wider text-left bg-slate-50 dark:bg-slate-900/50">
                    <th className="p-3">Nama Kategori</th>
                    <th className="p-3">Slug</th>
                    <th className="p-3">Deskripsi</th>
                    <th className="p-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {categories.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-slate-400 text-xs">
                        Belum ada kategori.
                      </td>
                    </tr>
                  ) : (
                    categories.map((cat) => (
                      <tr
                        key={cat.id_category}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30"
                      >
                        <td className="p-3 font-bold text-slate-900 dark:text-white">
                          {cat.name}
                        </td>
                        <td className="p-3 text-slate-500 font-mono text-xs">{cat.slug}</td>
                        <td className="p-3 text-slate-400 text-xs">{cat.description || "-"}</td>
                        <td className="p-3 text-right space-x-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-primary"
                            onClick={() => handleStartEdit(cat)}
                            title="Edit Kategori"
                          >
                            <Edit2 size={14} />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600"
                            disabled={deletingId === cat.id_category}
                            onClick={() => onDelete(cat.id_category)}
                            title="Hapus Kategori"
                          >
                            <Trash2 size={14} />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
