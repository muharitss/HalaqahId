import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { sekolahService } from "@/features/sekolah";
import { buildDynamicSchema } from "../validation/setoran.schema";
import type { JenisKontenSetoran } from "../../../types";

export function useDynamicSchema(jenisKonten: JenisKontenSetoran = "QURAN") {
  const { data: profileData } = useQuery({
    queryKey: ["schoolProfile"],
    queryFn: () => sekolahService.getProfile(),
  });

  const customFields = useMemo(() => {
    return (profileData?.data?.form_setoran_config as any[]) || [];
  }, [profileData]);

  const schoolTimezone = profileData?.data?.timezone?.trim() || "Asia/Jakarta";

  const schema = useMemo(
    () => buildDynamicSchema(customFields, jenisKonten),
    [customFields, jenisKonten]
  );

  return { schema, customFields, schoolTimezone };
}
