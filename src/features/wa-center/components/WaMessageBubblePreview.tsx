import { CheckCheck } from "lucide-react";
import { parseWaInlineFormatting } from "../utils/waCenterUtils";

interface WaMessageBubblePreviewProps {
  schoolName?: string;
  message: string;
  timestamp?: string;
}

export function WaMessageBubblePreview({
  schoolName = "Nomor resmi lembaga",
  message,
  timestamp = "16:32",
}: WaMessageBubblePreviewProps) {
  const lines = message.split("\n");

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-card">
        <div className="text-sm font-semibold text-foreground">
          Pratinjau Pesan WhatsApp
        </div>
        <div className="text-xs text-muted-foreground">{schoolName}</div>
      </div>
      <div className="bg-[#f4f4f5] dark:bg-muted/40 p-4 min-h-[240px]">
        <div className="rounded-xl bg-[#e2f6d4] text-[#09090b] p-3.5 space-y-2 border border-[#cceab8]">
          <div className="text-sm leading-relaxed space-y-1 break-words">
            {lines.map((line, lineIdx) => {
              if (!line.trim()) {
                return <div key={lineIdx} className="h-2" aria-hidden />;
              }
              const parts = parseWaInlineFormatting(line);
              return (
                <p key={lineIdx}>
                  {parts.map((part, pIdx) =>
                    part.style === "bold" ? (
                      <strong key={pIdx} className="font-semibold">
                        {part.text}
                      </strong>
                    ) : part.style === "italic" ? (
                      <em key={pIdx} className="italic">
                        {part.text}
                      </em>
                    ) : (
                      <span key={pIdx}>{part.text}</span>
                    )
                  )}
                </p>
              );
            })}
          </div>
          <div className="flex items-center justify-end gap-1 text-xs font-medium text-[#336400] tabular-nums">
            <span>{timestamp}</span>
            <span>· Terkirim</span>
            <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
          </div>
        </div>
      </div>
    </div>
  );
}
