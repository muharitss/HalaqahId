import React, { useState } from "react";
import { Edit2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BlogTag, BlogTagPayload } from "../api";
import { generateSlug, sanitizeSlugInput } from "../utils/blogUtils";

interface BlogTagsManagerProps {
  tags: BlogTag[];
  isSaving: boolean;
  deletingId: number | null;
  onCreate: (payload: BlogTagPayload) => Promise<void>;
  onUpdate: (id: number, payload: BlogTagPayload) => Promise<void>;
  onDelete: (id: number) => void;
}

export function BlogTagsManager({
  tags,
  isSaving,
  deletingId,
  onCreate,
  onUpdate,
  onDelete,
}: BlogTagsManagerProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
  };

  const handleStartEdit = (tag: BlogTag) => {
    setEditingId(tag.id_tag);
    setName(tag.name);
    setSlug(tag.slug);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanSlug = generateSlug(slug || name);
    if (!cleanName || !cleanSlug) return;

    const payload: BlogTagPayload = { name: cleanName, slug: cleanSlug };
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
              {editingId !== null ? "Edit Tag" : "Tambah Tag"}
            </CardTitle>
            <CardDescription>
              {editingId !== null
                ? "Perbarui nama atau slug tag."
                : "Buat tag postingan baru."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4 text-left">
              <div className="space-y-2">
                <Label htmlFor="tagName">Nama Tag</Label>
                <Input
                  id="tagName"
                  value={name}
                  onChange={(e) => {
                    const next = e.target.value;
                    setName(next);
                    if (editingId === null) {
                      setSlug(generateSlug(next));
                    }
                  }}
                  placeholder="Contoh: Tahfidz"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="tagSlug">Slug Tag</Label>
                <Input
                  id="tagSlug"
                  value={slug}
                  onChange={(e) => setSlug(sanitizeSlugInput(e.target.value))}
                  onBlur={() => setSlug((prev) => generateSlug(prev))}
                  placeholder="tahfidz"
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={isSaving} className="flex-1 font-bold">
                  {isSaving
                    ? "Menyimpan..."
                    : editingId !== null
                    ? "Perbarui Tag"
                    : "Simpan Tag"}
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
            <CardTitle className="text-lg">Daftar Tag</CardTitle>
          </CardHeader>
          <CardContent>
            {tags.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada tag.</p>
            ) : (
              <div className="flex flex-wrap gap-2 text-left">
                {tags.map((tag) => (
                  <div
                    key={tag.id_tag}
                    className="px-3.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2"
                  >
                    <span>#{tag.name}</span>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(tag)}
                      className="text-primary hover:opacity-80 shrink-0"
                      title="Edit Tag"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === tag.id_tag}
                      onClick={() => onDelete(tag.id_tag)}
                      className="text-red-500 hover:text-red-600 shrink-0 font-bold disabled:opacity-40"
                      title="Hapus Tag"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
