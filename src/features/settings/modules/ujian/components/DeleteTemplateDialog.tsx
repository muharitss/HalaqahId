import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { ExamTemplate } from "@/features/setoran/api/ujian-api";

interface DeleteTemplateDialogProps {
  isDeleteOpen: boolean;
  setIsDeleteOpen: (open: boolean) => void;
  selectedTemplate: ExamTemplate | null;
  handleDeleteTemplate: () => void;
  isDeletingTemplate: boolean;
}

export function DeleteTemplateDialog({
  isDeleteOpen,
  setIsDeleteOpen,
  selectedTemplate,
  handleDeleteTemplate,
  isDeletingTemplate,
}: DeleteTemplateDialogProps) {
  return (
    <AlertDialog
      open={isDeleteOpen}
      onOpenChange={(open) => {
        if (!isDeletingTemplate) setIsDeleteOpen(open);
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus Templat Ujian?</AlertDialogTitle>
          <AlertDialogDescription>
            Apakah Anda yakin ingin menghapus templat ujian{" "}
            <strong>
              {selectedTemplate?.nama_template || selectedTemplate?.nama_ujian}
            </strong>
            ? Tindakan ini tidak dapat dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2">
          <AlertDialogCancel disabled={isDeletingTemplate} className="h-9 text-xs">
            Batal
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDeleteTemplate();
            }}
            disabled={isDeletingTemplate}
            className="h-9 text-xs font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeletingTemplate && (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            )}
            {isDeletingTemplate ? "Menghapus..." : "Ya, Hapus"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
