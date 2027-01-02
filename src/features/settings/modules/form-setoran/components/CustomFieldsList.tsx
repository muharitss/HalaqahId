import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Settings,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CustomField } from "../types/form-setoran.types";
import { getFieldTypeLabel } from "../utils/formSetoranUtils";

interface CustomFieldsListProps {
  fields: CustomField[];
  handleRemoveField: (id: string) => void;
  onMoveField: (fromIndex: number, toIndex: number) => void;
}

export function CustomFieldsList({
  fields,
  handleRemoveField,
  onMoveField,
}: CustomFieldsListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  if (fields.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-muted-foreground border border-dashed border-border rounded-xl bg-muted/20">
        <Settings
          size={36}
          className="stroke-[1.4] mb-3 text-muted-foreground/60"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-foreground">
          Belum ada field tambahan
        </p>
        <p className="text-xs text-muted-foreground max-w-sm mt-1">
          Secara default, form setoran hanya menampilkan kolom inti. Tambahkan
          field baru jika sekolah Anda membutuhkan evaluasi tambahan.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border rounded-xl border border-border overflow-hidden bg-card">
      {fields.map((field, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === fields.length - 1;
        const isDragging = dragIndex === idx;
        const isDragOver = dragOverIndex === idx && dragIndex !== idx;

        return (
          <div
            key={field.id}
            draggable
            onDragStart={(e) => {
              setDragIndex(idx);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", String(idx));
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dragOverIndex !== idx) setDragOverIndex(idx);
            }}
            onDragLeave={() => {
              if (dragOverIndex === idx) setDragOverIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const sourceIdx =
                dragIndex !== null
                  ? dragIndex
                  : Number(e.dataTransfer.getData("text/plain"));
              if (Number.isInteger(sourceIdx) && sourceIdx !== idx) {
                onMoveField(sourceIdx, idx);
              }
              setDragIndex(null);
              setDragOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setDragOverIndex(null);
            }}
            className={cn(
              "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 transition-colors",
              isDragging && "opacity-50 bg-muted/40",
              isDragOver && "bg-sidebar-accent/40 ring-1 ring-inset ring-primary/40",
              !isDragging && !isDragOver && "hover:bg-muted/25"
            )}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className="mt-0.5 text-muted-foreground cursor-grab active:cursor-grabbing shrink-0 p-1 rounded hover:bg-muted"
                title="Seret untuk mengubah urutan"
                aria-hidden="true"
              >
                <GripVertical className="h-4 w-4" />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-foreground">
                    {field.label}
                  </span>
                  <code className="text-[11px] bg-muted text-muted-foreground px-2 py-0.5 rounded font-mono">
                    {field.id}
                  </code>
                </div>
                {field.type === "select" && field.options && field.options.length > 0 ? (
                  <p className="text-xs text-muted-foreground truncate max-w-md">
                    Opsi: {field.options.join(", ")}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Kolom input kustom urutan ke-{idx + 1} pada form setoran muhafiz.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2 pl-8 sm:pl-0 shrink-0 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Badge
                  variant="secondary"
                  className="rounded-full text-[11px] font-medium px-2.5 py-0.5"
                >
                  {getFieldTypeLabel(field.type)}
                </Badge>
                {field.required ? (
                  <Badge
                    variant="outline"
                    className="rounded-full text-[11px] font-medium px-2.5 py-0.5 border-destructive/30 bg-destructive/10 text-destructive"
                  >
                    Wajib
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="rounded-full text-[11px] font-medium px-2.5 py-0.5 text-muted-foreground"
                  >
                    Opsional
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isFirst}
                  onClick={() => onMoveField(idx, idx - 1)}
                  aria-label={`Pindahkan ${field.label} ke atas`}
                  title="Pindah ke atas"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isLast}
                  onClick={() => onMoveField(idx, idx + 1)}
                  aria-label={`Pindahkan ${field.label} ke bawah`}
                  title="Pindah ke bawah"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveField(field.id)}
                  aria-label={`Hapus field ${field.label}`}
                  className="h-8 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Hapus</span>
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
