import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, RotateCcw, Save, Send } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { WaRuleKey, WaTemplateItem } from "../types";
import { renderWaPreview } from "../utils/waCenterUtils";
import { WaMessageBubblePreview } from "./WaMessageBubblePreview";

interface TemplateEditorTabProps {
  templates: WaTemplateItem[];
  selectedRuleKey: WaRuleKey;
  onSelectRuleKey: (ruleKey: WaRuleKey) => void;
  schoolName: string;
  onSaveTemplate: (ruleKey: WaRuleKey, konten: string) => Promise<unknown>;
  onResetTemplate: (ruleKey: WaRuleKey) => Promise<unknown>;
  onTestTemplate: (ruleKey: WaRuleKey, targetPhone: string, konten: string) => Promise<unknown>;
  isSaving: boolean;
  isTesting: boolean;
}

export function TemplateEditorTab({
  templates,
  selectedRuleKey,
  onSelectRuleKey,
  schoolName,
  onSaveTemplate,
  onResetTemplate,
  onTestTemplate,
  isSaving,
  isTesting,
}: TemplateEditorTabProps) {
  const activeTemplate = useMemo(
    () => templates.find((t) => t.rule_key === selectedRuleKey) ?? templates[0],
    [templates, selectedRuleKey]
  );

  const [draft, setDraft] = useState("");
  const [testPhone, setTestPhone] = useState("");

  useEffect(() => {
    if (activeTemplate) {
      setDraft(activeTemplate.konten);
    }
  }, [activeTemplate]);

  if (!activeTemplate) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        Memuat daftar template pesan...
      </Card>
    );
  }

  const previewText = renderWaPreview(draft);
  const isTooLong = draft.length > 1500;
  const exclamations = (draft.match(/!/g) || []).length;

  const insertVariable = (token: string) => {
    setDraft((prev) => `${prev}${prev.endsWith(" ") || prev.endsWith("\n") || !prev ? "" : " "}${token}`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[240px_minmax(0,1fr)_360px] gap-5 items-start">
      {/* Left: 4 Template List */}
      <div className="space-y-2">
        <div className="text-sm font-semibold text-foreground px-1">Template Sistem</div>
        {templates.map((tpl) => {
          const isActive = tpl.rule_key === activeTemplate.rule_key;
          return (
            <Button
              key={tpl.rule_key}
              type="button"
              variant="ghost"
              onClick={() => onSelectRuleKey(tpl.rule_key)}
              className={cn(
                "w-full h-auto flex-col items-start gap-1 p-3 rounded-lg border text-left justify-start",
                isActive
                  ? "bg-[#e2f6d4] border-[#cceab8] text-[#336400] hover:bg-[#d8f0c8] hover:text-[#336400]"
                  : "bg-card border-border text-foreground hover:bg-muted/50"
              )}
            >
              <span className="text-sm font-semibold">{tpl.nama_template}</span>
              <span
                className={cn(
                  "text-xs font-normal",
                  isActive ? "text-[#336400]/80" : "text-muted-foreground"
                )}
              >
                {tpl.is_rule_enabled ? "Aktif" : "Nonaktif"} ·{" "}
                {tpl.is_default ? "Bawaan" : "Kustom"}
              </span>
            </Button>
          );
        })}
      </div>

      {/* Center: Editor */}
      <Card className="border-border shadow-xs">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {activeTemplate.nama_template}
              </h3>
              <p className="text-xs text-muted-foreground">
                Klik variabel di bawah untuk menyisipkan data santri secara otomatis
              </p>
            </div>
            {!activeTemplate.is_default ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void onResetTemplate(activeTemplate.rule_key)}
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                Reset Standar
              </Button>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Variabel Tersedia</div>
            <div className="flex flex-wrap gap-2">
              {activeTemplate.variables.map((token) => (
                <Button
                  key={token}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => insertVariable(token)}
                  className="h-7 rounded-full px-3 text-xs font-medium bg-muted/60 hover:bg-[#e2f6d4] hover:text-[#336400] hover:border-[#cceab8]"
                >
                  {token}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Textarea
              rows={9}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Tulis redaksi pesan WhatsApp..."
              className="text-sm leading-relaxed bg-muted/20"
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
              <span>{draft.length} / 1500 karakter</span>
              <Badge variant="outline" className="text-xs font-normal">
                {isTooLong ? "Melebihi batas" : "Aman dari filter spam"}
              </Badge>
            </div>
          </div>

          {exclamations >= 3 || draft.length > 1000 ? (
            <Alert className="bg-[#fef3c7] border-[#fde68a] text-[#92400e]">
              <AlertTriangle className="h-4 w-4 text-[#92400e]" />
              <AlertDescription className="text-xs text-[#92400e]">
                {exclamations >= 3
                  ? "Hindari tanda seru berlebihan agar pesan tidak terdeteksi spam oleh WhatsApp."
                  : "Pesan cukup panjang (>1000 karakter). Versi ringkas lebih nyaman dibaca di ponsel."}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-end gap-3 justify-between">
            <div className="space-y-1 flex-1 max-w-xs">
              <Label htmlFor="test-wa-phone" className="text-xs">
                Nomor Uji (opsional)
              </Label>
              <Input
                id="test-wa-phone"
                placeholder="0812xxxxxxxx"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isTesting || draft.trim().length < 10}
                onClick={() =>
                  void onTestTemplate(activeTemplate.rule_key, testPhone.trim(), draft)
                }
              >
                {isTesting ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 mr-1.5" />
                )}
                Kirim Uji ke Nomor Saya
              </Button>
              <Button
                type="button"
                disabled={isSaving || isTooLong || draft.trim().length < 10}
                onClick={() => void onSaveTemplate(activeTemplate.rule_key, draft)}
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-1.5" />
                )}
                Simpan Template
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Right: Live WA Preview */}
      <div className="space-y-2">
        <WaMessageBubblePreview
          schoolName={`Nomor resmi ${schoolName}`}
          message={previewText}
        />
        <p className="text-xs text-muted-foreground px-1">
          Simulasi dengan data santri Ahmad Rayyan · Halaqah Umar bin Khattab
        </p>
      </div>
    </div>
  );
}
