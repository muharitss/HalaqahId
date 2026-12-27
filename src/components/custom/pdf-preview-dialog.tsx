import React, { Suspense, lazy } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

const PdfPreviewInner = lazy(() => import("./pdf-preview-inner"));

interface PdfPreviewDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  document: React.ReactElement<any> | null;
  filename: string;
  title?: string;
}

export function PdfPreviewDialog({
  isOpen,
  onOpenChange,
  document: docElement,
  filename,
  title = "Pratinjau Dokumen PDF",
}: PdfPreviewDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] h-[90vh] sm:h-[85vh] flex flex-col p-6 gap-4">
        <DialogHeader className="pb-1 border-b">
          <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            Silakan tinjau tampilan dokumen sebelum mengunduh berkas laporan Anda.
          </DialogDescription>
        </DialogHeader>

        {isOpen && docElement ? (
          <div className="flex-1 min-h-0">
            <Suspense
              fallback={
                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground animate-pulse font-medium">
                    Memuat mesin PDF...
                  </p>
                </div>
              }
            >
              <PdfPreviewInner
                document={docElement}
                filename={filename}
                onClose={() => onOpenChange(false)}
              />
            </Suspense>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
