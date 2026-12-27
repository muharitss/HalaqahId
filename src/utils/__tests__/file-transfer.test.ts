import { describe, it, expect, vi, afterEach } from "vitest";
import { sanitizeFilenameSegment, downloadBlob } from "../download";
import { prepareImageForUpload } from "../image-prepare";
import { preloadLogoDataUrl } from "../pdf-logo";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("file transfer utilities", () => {
  it("sanitizeFilenameSegment strips invalid path/filename characters", () => {
    expect(sanitizeFilenameSegment("Halaqah Umar / Kelas 1!")).toBe(
      "halaqah-umar-kelas-1"
    );
    expect(sanitizeFilenameSegment("  April 2026  ")).toBe("april-2026");
  });

  it("downloadBlob attaches link to body, clicks, removes, and defers URL revocation", () => {
    vi.useFakeTimers();

    const click = vi.fn();
    const fakeAnchor = { href: "", download: "", click } as unknown as HTMLAnchorElement;
    const appendChild = vi.fn();
    const removeChild = vi.fn();
    const createObjectURL = vi.fn(() => "blob:mock-url");
    const revokeObjectURL = vi.fn();

    vi.stubGlobal("document", {
      createElement: vi.fn(() => fakeAnchor),
      body: { appendChild, removeChild },
    });
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });

    const blob = new Blob(['{"ok":true}'], { type: "application/json" });
    downloadBlob(blob, "export.json");

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(fakeAnchor.href).toBe("blob:mock-url");
    expect(fakeAnchor.download).toBe("export.json");
    expect(appendChild).toHaveBeenCalledWith(fakeAnchor);
    expect(click).toHaveBeenCalledTimes(1);
    expect(removeChild).toHaveBeenCalledWith(fakeAnchor);
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("prepareImageForUpload passes small raster files, rejects disallowed MIME and oversized raw files", async () => {
    const smallPng = new File([new Uint8Array(1024)], "logo.png", {
      type: "image/png",
    });
    const prepared = await prepareImageForUpload(smallPng);
    expect(prepared).toBe(smallPng);

    const exeFile = new File([new Uint8Array(128)], "bad.exe", {
      type: "application/x-msdownload",
    });
    await expect(prepareImageForUpload(exeFile)).rejects.toThrow(
      /Format gambar tidak didukung/
    );

    const hugeFile = new File([new Uint8Array(16 * 1024 * 1024)], "huge.jpg", {
      type: "image/jpeg",
    });
    await expect(prepareImageForUpload(hugeFile)).rejects.toThrow(/15 MB/);
  });

  it("preloadLogoDataUrl returns empty for missing URL and passes through PNG data URLs", async () => {
    expect(await preloadLogoDataUrl(undefined)).toBeUndefined();
    expect(await preloadLogoDataUrl("")).toBeUndefined();

    const dataUrl = "data:image/png;base64,iVBORw0KGgo=";
    vi.stubGlobal("window", {});
    vi.stubGlobal("Image", class {});
    expect(await preloadLogoDataUrl(dataUrl)).toBe(dataUrl);
  });
});
