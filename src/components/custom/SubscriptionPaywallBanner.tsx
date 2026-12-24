import { Lock, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

export interface SubscriptionErrorInfo {
  status: number;
  message: string;
  requiredFeature?: string;
  currentPlan?: string;
}

export function extractSubscriptionError(error: unknown): SubscriptionErrorInfo | null {
  if (!axios.isAxiosError(error)) return null;
  if (error.response?.status !== 402) return null;
  const data = error.response?.data as
    | { message?: string; data?: { required_feature?: string; current_plan?: string } }
    | undefined;
  return {
    status: 402,
    message: data?.message || "Fitur ini membutuhkan paket langganan aktif atau paket yang lebih tinggi.",
    requiredFeature: data?.data?.required_feature,
    currentPlan: data?.data?.current_plan,
  };
}

interface SubscriptionPaywallBannerProps {
  title: string;
  errorInfo: SubscriptionErrorInfo;
}

export function SubscriptionPaywallBanner({ title, errorInfo }: SubscriptionPaywallBannerProps) {
  const { user } = useAuth();
  const canManageSubscription = user?.role ? isKepalaRole(user.role) : false;

  return (
    <Card className="border-amber-500/30 bg-amber-500/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Akses fitur premium dibatasi oleh paket langganan sekolah saat ini.
              </CardDescription>
            </div>
          </div>
          {errorInfo.requiredFeature && (
            <Badge variant="outline" className="border-amber-500/40 text-amber-700 dark:text-amber-300 uppercase">
              Fitur: {errorInfo.requiredFeature}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-0">
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>{errorInfo.message}</p>
          {errorInfo.currentPlan && (
            <p className="text-xs">Paket aktif saat ini: <span className="font-semibold text-foreground">{errorInfo.currentPlan}</span></p>
          )}
        </div>
        {canManageSubscription ? (
          <Button asChild size="sm" className="shrink-0">
            <Link to="/kepala-muhafidz/subscription">
              <Sparkles className="h-4 w-4 mr-2" />
              Upgrade Paket Langganan
            </Link>
          </Button>
        ) : (
          <Badge variant="secondary">Hubungi Admin / Kepala Lembaga untuk upgrade paket</Badge>
        )}
      </CardContent>
    </Card>
  );
}
