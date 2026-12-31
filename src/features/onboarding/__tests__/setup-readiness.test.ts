import { describe, it, expect } from "vitest";
import {
  getReadinessStepStatus,
  POST_SIGNUP_GUIDE_STEPS,
} from "../utils/readiness";

describe("onboarding setup readiness helpers", () => {
  it("exports 6 ordered post-signup guide steps ending with Setoran pertama", () => {
    expect(POST_SIGNUP_GUIDE_STEPS).toHaveLength(6);
    expect(POST_SIGNUP_GUIDE_STEPS[0].key).toBe("profil_sekolah");
    expect(POST_SIGNUP_GUIDE_STEPS[1].key).toBe("tahun_ajaran");
    expect(POST_SIGNUP_GUIDE_STEPS[2].key).toBe("program_level");
    expect(POST_SIGNUP_GUIDE_STEPS[3].key).toBe("halaqah_muhafiz");
    expect(POST_SIGNUP_GUIDE_STEPS[4].key).toBe("santri_pertama");
    expect(POST_SIGNUP_GUIDE_STEPS[5].key).toBe("setoran_pertama");
  });

  it("returns explicit accessible status labels for completed, next, and pending steps", () => {
    expect(getReadinessStepStatus(true, false, "tahun_ajaran", "profil_sekolah")).toEqual({
      state: "done",
      label: "Selesai",
    });
    expect(getReadinessStepStatus(false, false, "tahun_ajaran", "tahun_ajaran")).toEqual({
      state: "next",
      label: "Berikutnya",
    });
    expect(getReadinessStepStatus(false, false, "tahun_ajaran", "santri_pertama")).toEqual({
      state: "pending",
      label: "Belum",
    });
    expect(getReadinessStepStatus(true, true, null, "setoran_pertama")).toEqual({
      state: "done",
      label: "Selesai",
    });
  });
});
