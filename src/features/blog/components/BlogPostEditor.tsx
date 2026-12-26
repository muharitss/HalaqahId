import React, { useMemo, useState } from "react";
import { Sparkles, CheckCircle, AlertTriangle, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import type {
  BlogAdminPostDetail,
  BlogCategory,
  BlogPostPayload,
  BlogPostStatus,
  BlogTag,
} from "../api";
import { TiptapEditor } from "./TiptapEditor";
import {
  generateSlug,
  hasMeaningfulHtmlContent,
  runBlogSeoAudit,
  sanitizeSlugInput,
} from "../utils/blogUtils";

interface BlogPostEditorProps {
  initialPost: BlogAdminPostDetail | null;
  categories: BlogCategory[];
  tags: BlogTag[];
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (payload: BlogPostPayload) => Promise<void>;
}

const normalizeInitialStatus = (raw?: string): BlogPostStatus => {
  if (raw === "PUBLISHED" || raw === "ARCHIVED") return raw;
  return "DRAFT";
};

export function BlogPostEditor({
  initialPost,
  categories,
  tags,
  isSaving,
  onCancel,
  onSubmit,
}: BlogPostEditorProps) {
  const editingPostId = initialPost?.id_post ?? null;
  const initialCategoryValue =
    initialPost?.category?.id_category &&
    categories.some((c) => c.id_category === initialPost.category?.id_category)
      ? initialPost.category.id_category.toString()
      : "none";

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [slug, setSlug] = useState(initialPost?.slug ?? "");
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [content, setContent] = useState(initialPost?.content ?? "");
  const [thumbnail, setThumbnail] = useState(initialPost?.thumbnail ?? "");
  const [categoryId, setCategoryId] = useState<string>(initialCategoryValue);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    initialPost?.tags ? initialPost.tags.map((t) => t.tag.id_tag) : []
  );
  const [status, setStatus] = useState<BlogPostStatus>(
    normalizeInitialStatus(initialPost?.status)
  );
  const [featured, setFeatured] = useState(Boolean(initialPost?.featured));
  const [metaTitle, setMetaTitle] = useState(initialPost?.meta_title ?? "");
  const [metaDesc, setMetaDesc] = useState(initialPost?.meta_description ?? "");
  const [metaKeywords, setMetaKeywords] = useState(initialPost?.meta_keywords ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(initialPost?.canonical_url ?? "");
  const [ogImage, setOgImage] = useState(initialPost?.og_image ?? "");
  const [targetKeyword, setTargetKeyword] = useState("");

  const seoAudit = useMemo(
    () =>
      runBlogSeoAudit({
        title,
        metaTitle,
        metaDesc,
        canonicalUrl,
        thumbnail,
        content,
        targetKeyword,
      }),
    [title, metaTitle, metaDesc, canonicalUrl, thumbnail, content, targetKeyword]
  );

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingPostId) {
      setSlug(generateSlug(val));
    }
  };

  const handleTagToggle = (id: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((tId) => tId !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSlug = generateSlug(slug || title);

    if (!cleanTitle || !cleanSlug) {
      toast.error("Judul dan slug wajib diisi");
      return;
    }

    if (!hasMeaningfulHtmlContent(content)) {
      toast.error("Konten artikel tidak boleh kosong");
      return;
    }

    try {
      await onSubmit({
        title: cleanTitle,
        slug: cleanSlug,
        excerpt: excerpt.trim(),
        content,
        thumbnail: thumbnail.trim(),
        meta_title: metaTitle.trim(),
        meta_description: metaDesc.trim(),
        meta_keywords: metaKeywords.trim(),
        canonical_url: canonicalUrl.trim(),
        og_image: ogImage.trim(),
        status,
        featured,
        id_category: categoryId === "none" ? null : Number.parseInt(categoryId, 10),
        tagIds: selectedTagIds,
      });
    } catch {
      // Handled by mutation onError toast
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Main Form Fields */}
      <div className="lg:col-span-8 space-y-6 text-left">
        <Card className="border border-primary/5">
          <CardHeader className="flex flex-row items-center justify-between border-b pb-4 mb-4">
            <div>
              <CardTitle className="text-lg">
                {editingPostId ? "Edit Artikel" : "Tulis Artikel Baru"}
              </CardTitle>
              <CardDescription>Tulis konten informatif berkualitas tinggi.</CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={onCancel}
              className="text-xs font-bold"
            >
              Batal
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="postTitle">Judul Artikel *</Label>
              <Input
                id="postTitle"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Masukkan judul artikel yang menarik..."
                required
                className="text-base font-bold py-5"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="postSlug">Slug URL *</Label>
              <Input
                id="postSlug"
                value={slug}
                onChange={(e) => setSlug(sanitizeSlugInput(e.target.value))}
                onBlur={() => setSlug((prev) => generateSlug(prev))}
                placeholder="slug-url-artikel"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="postExcerpt">Kutipan / Ringkasan Pendek (Excerpt)</Label>
              <textarea
                id="postExcerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Tulis ringkasan singkat isi artikel untuk meta description..."
                rows={3}
                className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl text-sm focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <div className="space-y-2">
              <Label>Konten Utama Artikel *</Label>
              <TiptapEditor
                key={editingPostId ?? "new"}
                content={content}
                onChange={(html) => setContent(html)}
              />
            </div>
          </CardContent>
        </Card>

        {/* SEO Settings card */}
        <Card className="border border-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">Optimasi Metadata SEO</CardTitle>
            <CardDescription>
              Konfigurasi detail meta tag untuk pencarian Google &amp; Media Sosial.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="metaTitle">Meta Title</Label>
                <Input
                  id="metaTitle"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Masukkan judul SEO spesifik..."
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                  <span>Rekomendasi: 30-60 karakter</span>
                  <span
                    className={
                      metaTitle.length > 60 || metaTitle.length < 30
                        ? "text-amber-500"
                        : "text-emerald-500"
                    }
                  >
                    {metaTitle.length} karakter
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="metaKeywords">Meta Keywords</Label>
                <Input
                  id="metaKeywords"
                  value={metaKeywords}
                  onChange={(e) => setMetaKeywords(e.target.value)}
                  placeholder="tahfidz, halaqah, aplikasi quran"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="metaDesc">Meta Description</Label>
              <textarea
                id="metaDesc"
                value={metaDesc}
                onChange={(e) => setMetaDesc(e.target.value)}
                placeholder="Tulis deskripsi ringkas yang membujuk pencari Google mengklik halaman ini..."
                rows={3}
                className="w-full px-4 py-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl text-sm focus:outline-none focus:border-primary resize-none"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>Rekomendasi: 80-160 karakter</span>
                <span
                  className={
                    metaDesc.length > 160 || metaDesc.length < 80
                      ? "text-amber-500"
                      : "text-emerald-500"
                  }
                >
                  {metaDesc.length} karakter
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="canonicalUrl">Canonical URL</Label>
                <Input
                  id="canonicalUrl"
                  value={canonicalUrl}
                  onChange={(e) => setCanonicalUrl(e.target.value)}
                  placeholder="https://halaqah-id.vercel.app/blog/..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ogImage">Open Graph (OG) Image URL</Label>
                <Input
                  id="ogImage"
                  value={ogImage}
                  onChange={(e) => setOgImage(e.target.value)}
                  placeholder="URL Gambar spesifik untuk Share WA/FB..."
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right sidebar settings & preview */}
      <div className="lg:col-span-4 space-y-6 text-left">
        <Card className="border border-primary/5">
          <CardHeader>
            <CardTitle className="text-base">Pengaturan Artikel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="selectCategory">Pilih Kategori</Label>
              <Select value={categoryId} onValueChange={(val) => setCategoryId(val)}>
                <SelectTrigger id="selectCategory">
                  <SelectValue placeholder="Pilih Kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Tanpa Kategori</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id_category} value={cat.id_category.toString()}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="selectStatus">Status Publikasi</Label>
              <Select
                value={status}
                onValueChange={(val) => setStatus(val as BlogPostStatus)}
              >
                <SelectTrigger id="selectStatus">
                  <SelectValue placeholder="Pilih Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DRAFT">Draft (Disimpan Internal)</SelectItem>
                  <SelectItem value="PUBLISHED">Published (Terbit Publik)</SelectItem>
                  <SelectItem value="ARCHIVED">Archived (Diarsipkan)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-900 p-3.5 rounded-xl border">
              <input
                type="checkbox"
                id="isFeatured"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4.5 h-4.5 text-primary border-slate-300 rounded focus:ring-primary"
              />
              <Label
                htmlFor="isFeatured"
                className="cursor-pointer font-bold text-xs select-none"
              >
                Jadikan Artikel Unggulan (Featured)
              </Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbUrl">URL Thumbnail / Image Cover</Label>
              <Input
                id="thumbUrl"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder="https://image-url.jpg"
              />
            </div>

            <div className="space-y-2">
              <Label>Pilih Tag Postingan</Label>
              <div className="flex flex-wrap gap-1.5 border border-slate-200 dark:border-slate-800 p-3.5 rounded-xl max-h-[140px] overflow-y-auto bg-slate-50/50">
                {tags.length === 0 ? (
                  <span className="text-xs text-slate-400">Belum ada tag.</span>
                ) : (
                  tags.map((tag) => {
                    const isSelected = selectedTagIds.includes(tag.id_tag);
                    return (
                      <button
                        key={tag.id_tag}
                        type="button"
                        onClick={() => handleTagToggle(tag.id_tag)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                          isSelected
                            ? "bg-primary text-white border-primary"
                            : "bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        #{tag.name}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSaving}
              className="w-full py-4 font-bold text-sm shadow-md"
            >
              {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </CardContent>
        </Card>

        <Card className="border border-primary/5">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <Search size={15} className="text-slate-400" />
              Google Search Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-2">
            <span className="text-[11px] text-slate-500 font-medium block">
              https://halaqah-id.vercel.app/blog/{slug || "slug-post"}
            </span>
            <h4 className="text-lg font-bold text-blue-600 hover:underline cursor-pointer leading-tight">
              {metaTitle || title || "Judul Artikel Default..."}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {metaDesc ||
                excerpt ||
                "Meta description artikel akan terangkum di sini untuk pencarian Google..."}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-primary/5">
          <CardHeader className="pb-3 border-b flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles size={15} className="text-primary" />
              SEO Audit Panel
            </CardTitle>
            <span
              className={`px-2 py-0.5 text-xs font-black rounded-lg ${
                seoAudit.score > 80
                  ? "bg-emerald-100 text-emerald-800"
                  : seoAudit.score > 50
                  ? "bg-amber-100 text-amber-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              Score: {seoAudit.score}
            </span>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="targetKeyword" className="text-xs">
                Fokus Kata Kunci (Target Keyword)
              </Label>
              <Input
                id="targetKeyword"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                placeholder="Contoh: aplikasi tahfidz"
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-3 pt-2">
              {seoAudit.warnings.map((warning, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-start text-xs text-amber-600 font-medium"
                >
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>{warning}</span>
                </div>
              ))}
              {seoAudit.passes.map((pass, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-start text-xs text-emerald-600 font-medium"
                >
                  <CheckCircle size={14} className="shrink-0 mt-0.5" />
                  <span>{pass}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
