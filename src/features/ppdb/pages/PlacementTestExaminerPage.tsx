import { ClipboardCheck } from "lucide-react";
import { Term } from "@/components/ui/Term";
import { PlacementTestWorkspace } from "../components/PlacementTestWorkspace";

export default function PlacementTestExaminerPage() {
  return (
    <div className="w-full space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-primary" />
          Ruang Tes Penempatan
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Nilai bacaan & hafalan awal calon <Term code="SANTRI" /> dan tentukan rekomendasi{" "}
          <Term code="HALAQAH" /> tujuan.
        </p>
      </div>

      <PlacementTestWorkspace />
    </div>
  );
}
