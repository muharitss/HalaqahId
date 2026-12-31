import { useEffect, useState } from "react";
import { Loader2, Shield } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UpdateWaGatewayPayload, WaGatewayConfigData, WaGatewayProvider } from "../types";

interface GatewayConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: WaGatewayConfigData;
  isSaving: boolean;
  onSave: (payload: UpdateWaGatewayPayload) => Promise<unknown>;
}

export function GatewayConfigDialog({
  open,
  onOpenChange,
  config,
  isSaving,
  onSave,
}: GatewayConfigDialogProps) {
  const [provider, setProvider] = useState<WaGatewayProvider>(config.provider);
  const [senderPhone, setSenderPhone] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiUrl, setApiUrl] = useState("");
  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [quietStart, setQuietStart] = useState(config.quiet_start);
  const [quietEnd, setQuietEnd] = useState(config.quiet_end);
  const [throttleMin, setThrottleMin] = useState(String(config.throttle_min_sec));
  const [throttleMax, setThrottleMax] = useState(String(config.throttle_max_sec));
  const [dailyLimit, setDailyLimit] = useState(String(config.daily_limit));
  const [requireOptIn, setRequireOptIn] = useState(config.require_opt_in);

  useEffect(() => {
    if (open) {
      setProvider(config.provider);
      setSenderPhone("");
      setApiKey("");
      setApiUrl("");
      setPhoneNumberId("");
      setQuietStart(config.quiet_start);
      setQuietEnd(config.quiet_end);
      setThrottleMin(String(config.throttle_min_sec));
      setThrottleMax(String(config.throttle_max_sec));
      setDailyLimit(String(config.daily_limit));
      setRequireOptIn(config.require_opt_in);
    }
  }, [open, config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: UpdateWaGatewayPayload = {
      provider,
      quiet_start: quietStart,
      quiet_end: quietEnd,
      throttle_min_sec: Number(throttleMin) || 8,
      throttle_max_sec: Number(throttleMax) || 18,
      daily_limit: Number(dailyLimit) || 300,
      require_opt_in: requireOptIn,
    };
    if (senderPhone.trim()) payload.sender_phone = senderPhone.trim();
    if (apiKey.trim()) payload.api_key = apiKey.trim();
    if (apiUrl.trim()) payload.api_url = apiUrl.trim();
    if (phoneNumberId.trim()) payload.phone_number_id = phoneNumberId.trim();

    await onSave(payload);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4 text-primary" />
            Konfigurasi Gateway &amp; Anti-Blokir
          </DialogTitle>
          <DialogDescription className="text-xs">
            Kredensial API disimpan terenkripsi AES-256-GCM di server. Kosongkan field token jika tidak ingin mengubahnya.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wa-provider">Provider Gateway</Label>
            <Select value={provider} onValueChange={(v) => setProvider(v as WaGatewayProvider)}>
              <SelectTrigger id="wa-provider">
                <SelectValue placeholder="Pilih provider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="FONNTE">Fonnte</SelectItem>
                <SelectItem value="WABLAS">Wablas</SelectItem>
                <SelectItem value="META_CLOUD">Meta Cloud API (Resmi)</SelectItem>
                <SelectItem value="CONSOLE_DEV">Console Dev (Simulasi)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="wa-sender">Nomor Pengirim (opsional)</Label>
              <Input
                id="wa-sender"
                placeholder={config.sender_masked || "081234564410"}
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wa-apikey">API Key / Token</Label>
              <Input
                id="wa-apikey"
                type="password"
                placeholder={config.has_credentials ? "Tersimpan terenkripsi" : "Masukkan token API"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>
          </div>

          {provider === "META_CLOUD" ? (
            <div className="space-y-1.5">
              <Label htmlFor="wa-phone-id">Meta Phone Number ID</Label>
              <Input
                id="wa-phone-id"
                placeholder="Contoh: 1092384756123"
                value={phoneNumberId}
                onChange={(e) => setPhoneNumberId(e.target.value)}
              />
            </div>
          ) : provider !== "CONSOLE_DEV" ? (
            <div className="space-y-1.5">
              <Label htmlFor="wa-api-url">Endpoint Kustom (opsional)</Label>
              <Input
                id="wa-api-url"
                placeholder={
                  provider === "FONNTE"
                    ? "https://api.fonnte.com/send"
                    : "https://pati.wablas.com/api/send-message"
                }
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
              />
            </div>
          ) : null}

          <div className="pt-2 border-t border-border space-y-3">
            <div className="text-xs font-semibold text-foreground">
              Pengaman Anti-Blokir ({config.timezone_label})
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="wa-qstart">Mulai Jam Tenang</Label>
                <Input
                  id="wa-qstart"
                  placeholder="21:00"
                  value={quietStart}
                  onChange={(e) => setQuietStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wa-qend">Selesai Jam Tenang</Label>
                <Input
                  id="wa-qend"
                  placeholder="06:00"
                  value={quietEnd}
                  onChange={(e) => setQuietEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="wa-tmin">Jeda Min (dtk)</Label>
                <Input
                  id="wa-tmin"
                  type="number"
                  min={0}
                  max={120}
                  value={throttleMin}
                  onChange={(e) => setThrottleMin(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wa-tmax">Jeda Maks (dtk)</Label>
                <Input
                  id="wa-tmax"
                  type="number"
                  min={0}
                  max={180}
                  value={throttleMax}
                  onChange={(e) => setThrottleMax(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wa-limit">Batas / Hari</Label>
                <Input
                  id="wa-limit"
                  type="number"
                  min={10}
                  max={5000}
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3">
              <div>
                <div className="text-sm font-medium text-foreground">Filter Wajib Opt-In</div>
                <div className="text-xs text-muted-foreground">
                  Hanya kirim pesan otomatis ke wali dengan izin WA aktif
                </div>
              </div>
              <Switch checked={requireOptIn} onCheckedChange={setRequireOptIn} />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Simpan Pengaturan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
