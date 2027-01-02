import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AvatarPreview } from "./components/AvatarPreview";
import { AvatarActions } from "./components/AvatarActions";
import { AvatarCropDialog } from "./components/AvatarCropDialog";
import { useAvatarUploadFlow } from "./hooks/use-avatar-upload-flow";
import type { AvatarUploadProps } from "./types";

export function AvatarUpload({
  currentPhotoUrl,
  name,
  onUpload,
  onRemove,
  disabled = false,
  className,
}: AvatarUploadProps) {
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const {
    fileInputRef,
    isCropOpen,
    setIsCropOpen,
    selectedImageSrc,
    isUploading,
    isRemoving,
    handleFileChange,
    handleApplyCrop,
    handleRemovePhoto,
    openFilePicker,
  } = useAvatarUploadFlow({ onUpload, onRemove });

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/jpg"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled || isUploading || isRemoving}
      />

      {/* 1. Avatar Preview */}
      <AvatarPreview
        name={name}
        photoUrl={currentPhotoUrl}
        disabled={disabled}
        isUploading={isUploading}
        isRemoving={isRemoving}
        onCameraClick={openFilePicker}
      />

      {/* 2. Action Buttons */}
      <AvatarActions
        hasPhoto={Boolean(currentPhotoUrl)}
        disabled={disabled}
        isUploading={isUploading}
        isRemoving={isRemoving}
        onUploadClick={openFilePicker}
        onRemoveClick={onRemove ? () => setConfirmRemoveOpen(true) : undefined}
      />

      {/* 3. Crop & Resize Dialog */}
      <AvatarCropDialog
        isOpen={isCropOpen}
        onOpenChange={setIsCropOpen}
        imageSrc={selectedImageSrc}
        isUploading={isUploading}
        onApplyCrop={handleApplyCrop}
      />

      {/* 4. Confirm Remove Avatar Dialog */}
      <AlertDialog open={confirmRemoveOpen} onOpenChange={setConfirmRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Foto Profil?</AlertDialogTitle>
            <AlertDialogDescription>
              Foto profil Anda akan dihapus dan diganti dengan inisial nama pada header aplikasi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>Batal</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={isRemoving}
              onClick={async () => {
                await handleRemovePhoto();
                setConfirmRemoveOpen(false);
              }}
            >
              {isRemoving ? "Menghapus..." : "Ya, Hapus Foto"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default AvatarUpload;
