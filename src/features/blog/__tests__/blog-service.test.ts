import { describe, it, expect, vi, beforeEach } from "vitest";
import axiosClient from "@/lib/axiosClient";
import { blogService } from "../api/services/blogService";

vi.mock("@/lib/axiosClient", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("blogService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends name, slug, and description when creating a category", async () => {
    vi.mocked(axiosClient.post).mockResolvedValueOnce({ data: { success: true, data: {} } });

    await blogService.createAdminCategory({
      name: "Tips",
      slug: "tips",
      description: "Tips mengajar",
    });

    expect(axiosClient.post).toHaveBeenCalledWith("/blog/admin/categories", {
      name: "Tips",
      slug: "tips",
      description: "Tips mengajar",
    });
  });

  it("sends name and slug when creating a tag", async () => {
    vi.mocked(axiosClient.post).mockResolvedValueOnce({ data: { success: true, data: {} } });

    await blogService.createAdminTag({ name: "Tahfidz", slug: "tahfidz" });

    expect(axiosClient.post).toHaveBeenCalledWith("/blog/admin/tags", {
      name: "Tahfidz",
      slug: "tahfidz",
    });
  });

  it("calls update endpoints for categories and tags", async () => {
    vi.mocked(axiosClient.put).mockResolvedValue({ data: { success: true, data: {} } });

    await blogService.updateAdminCategory(3, { name: "Baru", slug: "baru", description: "" });
    await blogService.updateAdminTag(4, { name: "Murojaah", slug: "murojaah" });

    expect(axiosClient.put).toHaveBeenCalledWith("/blog/admin/categories/3", {
      name: "Baru",
      slug: "baru",
      description: "",
    });
    expect(axiosClient.put).toHaveBeenCalledWith("/blog/admin/tags/4", {
      name: "Murojaah",
      slug: "murojaah",
    });
  });

  it("fetches admin post detail by id", async () => {
    vi.mocked(axiosClient.get).mockResolvedValueOnce({ data: { success: true, data: {} } });

    await blogService.getAdminPostById(42);

    expect(axiosClient.get).toHaveBeenCalledWith("/blog/admin/posts/42");
  });

  it("passes permanent=true only when explicitly deleting permanently", async () => {
    vi.mocked(axiosClient.delete).mockResolvedValue({ data: { success: true, data: null } });

    await blogService.deleteAdminPost(7);
    await blogService.deleteAdminPost(7, true);

    expect(axiosClient.delete).toHaveBeenNthCalledWith(1, "/blog/admin/posts/7", {
      params: undefined,
    });
    expect(axiosClient.delete).toHaveBeenNthCalledWith(2, "/blog/admin/posts/7", {
      params: { permanent: "true" },
    });
  });
});
