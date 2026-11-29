import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isKepalaRole } from "@/types/domain/enums";

interface SubscriptionEventDetail {
  message?: string;
  required_feature?: string;
  current_plan?: string;
  status?: string;
}

export function SubscriptionRequiredModal() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isKepala = user?.role ? isKepalaRole(user.role) : false;

  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<SubscriptionEventDetail>({});

  useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<SubscriptionEventDetail>;
      setDetail(customEvent.detail || {});
      setOpen(true);
    };
    window.addEventListener("halaqah:subscription-required", handler);
    return () => window.removeEventListener("halaqah:subscription-required", handler);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Lock className="h-5 w-5" />
            <DialogTitle>Upgrade Paket Langganan Diperlukan</DialogTitle>
          </div>
          <DialogDescription className="pt-1">
            {detail.message || "Fitur ini belum tersedia pada paket langganan sekolah saat ini."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 py-1">
          {detail.required_feature && (
            <Badge variant="outline" className="uppercase">
              Fitur: {detail.required_feature}
            </Badge>
          )}
          {detail.current_plan && (
            <Badge variant="secondary">Paket Saat Ini: {detail.current_plan}</Badge>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Tutup
          </Button>
          {isKepala && (
            <Button
              onClick={() => {
                setOpen(false);
                navigate("/kepala-muhafidz/subscription");
              }}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Kelola Langganan
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
