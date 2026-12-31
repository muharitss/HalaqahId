import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getRoleBasePath } from "@/config/navigation";
import { useWaCenterOverview, useWaLogs, useWaMutations, useWaTemplates } from "../hooks/useWaCenter";
import type { WaRuleKey } from "../types";
import { OtomasiGatewayTab } from "../components/OtomasiGatewayTab";
import { TemplateEditorTab } from "../components/TemplateEditorTab";
import { BroadcastTab } from "../components/BroadcastTab";
import { DeliveryLogTab } from "../components/DeliveryLogTab";

const VALID_TABS = new Set(["otomasi", "template", "broadcast", "log"]);

export default function WaCenterPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "otomasi";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "otomasi";

  const [selectedRuleKey, setSelectedRuleKey] = useState<WaRuleKey>("SETORAN_HARIAN");
  const [logStatus, setLogStatus] = useState("ALL");
  const [logSearch, setLogSearch] = useState("");

  const overviewQuery = useWaCenterOverview();
  const templatesQuery = useWaTemplates();
  const logsQuery = useWaLogs({ status: logStatus, search: logSearch, limit: 25 });
  const mutations = useWaMutations();

  const setActiveTab = (tab: string) => {
    setSearchParams({ tab }, { replace: true });
  };

  const handleEditTemplate = (ruleKey: WaRuleKey) => {
    setSelectedRuleKey(ruleKey);
    setActiveTab("template");
  };

  const basePath = getRoleBasePath(user?.role);

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        Gagal memuat pusat otomasi WhatsApp. Pastikan sekolah aktif sudah dipilih dan akun Anda memiliki akses WA Center.
      </Card>
    );
  }

  const overview = overviewQuery.data;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#e2f6d4] text-[#336400] flex items-center justify-center shrink-0">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              WA Center
            </h1>
            <p className="text-sm text-muted-foreground">
              Pusat otomasi komunikasi tenang &amp; pengaman anti-blokir untuk {overview.sekolah.nama_sekolah}
            </p>
          </div>
        </div>
        <Badge variant="secondary" className="self-start sm:self-center text-xs rounded-full px-3 py-1">
          {overview.sekolah.timezone_label} · {overview.sekolah.timezone}
        </Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
        <TabsList className="bg-card border border-border p-1 h-auto flex-wrap justify-start rounded-xl">
          <TabsTrigger
            value="otomasi"
            className="rounded-lg px-4 py-2 text-sm data-[state=active]:bg-[#e2f6d4] data-[state=active]:text-[#336400]"
          >
            Otomasi &amp; Gateway
          </TabsTrigger>
          <TabsTrigger
            value="template"
            className="rounded-lg px-4 py-2 text-sm data-[state=active]:bg-[#e2f6d4] data-[state=active]:text-[#336400]"
          >
            Template Pesan
          </TabsTrigger>
          <TabsTrigger
            value="broadcast"
            className="rounded-lg px-4 py-2 text-sm data-[state=active]:bg-[#e2f6d4] data-[state=active]:text-[#336400]"
          >
            Broadcast
          </TabsTrigger>
          <TabsTrigger
            value="log"
            className="rounded-lg px-4 py-2 text-sm data-[state=active]:bg-[#e2f6d4] data-[state=active]:text-[#336400] gap-1.5"
          >
            <span>Log Pengiriman</span>
            {overview.metrics_today.failed > 0 ? (
              <Badge
                variant="outline"
                className="bg-[#fef2f2] text-[#b91c1c] border-[#fecaca] px-1.5 py-0 text-xs tabular-nums"
              >
                {overview.metrics_today.failed}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="otomasi" className="mt-0">
          <OtomasiGatewayTab
            overview={overview}
            onEditTemplate={handleEditTemplate}
            onTestGateway={() => mutations.testGateway.mutate()}
            isTestingGateway={mutations.testGateway.isPending}
            onPauseGateway={(paused) => mutations.pauseGateway.mutate(paused)}
            isPausing={mutations.pauseGateway.isPending}
            onToggleRule={(ruleKey, is_enabled) =>
              mutations.updateRule.mutate({ ruleKey, payload: { is_enabled } })
            }
            onUpdateGateway={(payload) => mutations.updateGateway.mutateAsync(payload)}
            isUpdatingGateway={mutations.updateGateway.isPending}
          />
        </TabsContent>

        <TabsContent value="template" className="mt-0">
          <TemplateEditorTab
            templates={templatesQuery.data || []}
            selectedRuleKey={selectedRuleKey}
            onSelectRuleKey={setSelectedRuleKey}
            schoolName={overview.sekolah.nama_sekolah}
            onSaveTemplate={(ruleKey, konten) =>
              mutations.updateTemplate.mutateAsync({ ruleKey, konten })
            }
            onResetTemplate={(ruleKey) => mutations.resetTemplate.mutateAsync(ruleKey)}
            onTestTemplate={(ruleKey, target_phone, konten) =>
              mutations.testTemplate.mutateAsync({
                ruleKey,
                target_phone: target_phone || undefined,
                konten,
              })
            }
            isSaving={mutations.updateTemplate.isPending}
            isTesting={mutations.testTemplate.isPending}
          />
        </TabsContent>

        <TabsContent value="broadcast" className="mt-0">
          <BroadcastTab
            halaqahOptions={overview.halaqah_options}
            onCreateBroadcast={(payload) => mutations.createBroadcast.mutateAsync(payload)}
            isSubmitting={mutations.createBroadcast.isPending}
          />
        </TabsContent>

        <TabsContent value="log" className="mt-0">
          <DeliveryLogTab
            logsData={logsQuery.data}
            isLoading={logsQuery.isLoading}
            statusFilter={logStatus}
            onStatusFilterChange={setLogStatus}
            search={logSearch}
            onSearchChange={setLogSearch}
            onRetrySingle={(id) => mutations.retryLog.mutate(id)}
            onRetryBatch={() => mutations.retryFailedBatch.mutate(undefined)}
            isRetryingBatch={mutations.retryFailedBatch.isPending}
            santriEditBasePath={`${basePath}/santri`}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
