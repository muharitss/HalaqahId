import { Upload, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AvatarActionsProps {
  hasPhoto: boolean;
  disabled?: boolean;
  isUploading: boolean;
  isRemoving: boolean;
  onUploadClick: () => void;
  onRemoveClick?: () => void;
}

export function AvatarActions({
  hasPhoto,
  disabled,
  isUploading,
  isRemoving,
  onUploadClick,
  onRemoveClick,
}: AvatarActionsProps) {
  return (
    <div className="flex items-center gap-2 mt-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onUploadClick}
        disabled={disabled || isUploading || isRemoving}
        className="h-8 text-xs gap-1.5 rounded-md px-3 shadow-xs"
      >
        <Upload className="h-3.5 w-3.5 text-primary" />
        Ubah Foto
      </Button>

      {hasPhoto && onRemoveClick && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemoveClick}
          disabled={disabled || isUploading || isRemoving}
          className="h-8 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 rounded-md px-2.5 gap-1"
          aria-label="Hapus foto profil"
          title="Hapus foto profil"
        >
          {isRemoving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
          <span>Hapus</span>
        </Button>
      )}
    </div>
  );
}
