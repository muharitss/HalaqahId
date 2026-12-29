import { useState } from "react";
import type { AuthUser } from "@/types/domain/auth";
import type { UserProfileData, ProfilFormValues } from "../../../types";
import { profileFormSchema } from "../../../validation/profile.schema";

export type ProfilFieldErrors = Partial<
  Record<"name" | "nomor_telepon" | "bio" | "spesialisasi" | "no_ijazah", string>
>;

interface UseEditProfilFormOptions {
  user: AuthUser | UserProfileData;
  isEditing: boolean;
  onSave: (values: ProfilFormValues) => void;
  onEdit: () => void;
}

export function useEditProfilForm({
  user,
  isEditing,
  onSave,
  onEdit,
}: UseEditProfilFormOptions) {
  const initialName =
    ("nama_lengkap" in user && user.nama_lengkap) || user.name || "";
  const initialPhone = user.nomor_telepon || "";
  const initialBio = ("bio" in user && user.bio) || "";
  const initialSpesialisasi =
    ("spesialisasi" in user && user.spesialisasi) || "";
  const initialNoIjazah = ("no_ijazah" in user && user.no_ijazah) || "";

  const [name, setName] = useState(initialName);
  const [nomorTelepon, setNomorTelepon] = useState(initialPhone);
  const [bio, setBio] = useState(initialBio);
  const [spesialisasi, setSpesialisasi] = useState(initialSpesialisasi);
  const [noIjazah, setNoIjazah] = useState(initialNoIjazah);
  const [errors, setErrors] = useState<ProfilFieldErrors>({});

  const [prevValues, setPrevValues] = useState({
    initialName,
    initialPhone,
    initialBio,
    initialSpesialisasi,
    initialNoIjazah,
  });

  if (
    !isEditing &&
    (prevValues.initialName !== initialName ||
      prevValues.initialPhone !== initialPhone ||
      prevValues.initialBio !== initialBio ||
      prevValues.initialSpesialisasi !== initialSpesialisasi ||
      prevValues.initialNoIjazah !== initialNoIjazah)
  ) {
    setPrevValues({
      initialName,
      initialPhone,
      initialBio,
      initialSpesialisasi,
      initialNoIjazah,
    });
    setName(initialName);
    setNomorTelepon(initialPhone);
    setBio(initialBio);
    setSpesialisasi(initialSpesialisasi);
    setNoIjazah(initialNoIjazah);
    setErrors({});
  }

  const isMuhafizOrKoordinator =
    user.role === "MUHAFIZ" ||
    user.role === "KOORDINATOR_TAHFIZ" ||
    ("roles" in user &&
      (user.roles?.includes("MUHAFIZ") ||
        user.roles?.includes("KOORDINATOR_TAHFIZ")));

  const clearFieldError = (field: keyof ProfilFieldErrors) => {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = {
      name: name.trim(),
      nama_lengkap: name.trim(),
      nomor_telepon: nomorTelepon.trim(),
      bio: bio.trim(),
      spesialisasi: isMuhafizOrKoordinator ? spesialisasi.trim() : undefined,
      no_ijazah: isMuhafizOrKoordinator ? noIjazah.trim() : undefined,
    };

    const parsed = profileFormSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: ProfilFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ProfilFieldErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    const payload: ProfilFormValues = {
      name: parsed.data.name,
      nama_lengkap: parsed.data.name,
      nomor_telepon: parsed.data.nomor_telepon ?? "",
      bio: parsed.data.bio ?? "",
      ...(isMuhafizOrKoordinator
        ? {
            spesialisasi: parsed.data.spesialisasi ?? "",
            no_ijazah: parsed.data.no_ijazah ?? "",
          }
        : {}),
    };
    onSave(payload);
  };

  const handleStartEdit = () => {
    setName(initialName);
    setNomorTelepon(initialPhone);
    setBio(initialBio);
    setSpesialisasi(initialSpesialisasi);
    setNoIjazah(initialNoIjazah);
    setErrors({});
    onEdit();
  };

  return {
    name,
    setName: (v: string) => {
      setName(v);
      clearFieldError("name");
    },
    nomorTelepon,
    setNomorTelepon: (v: string) => {
      setNomorTelepon(v);
      clearFieldError("nomor_telepon");
    },
    bio,
    setBio: (v: string) => {
      setBio(v);
      clearFieldError("bio");
    },
    spesialisasi,
    setSpesialisasi: (v: string) => {
      setSpesialisasi(v);
      clearFieldError("spesialisasi");
    },
    noIjazah,
    setNoIjazah: (v: string) => {
      setNoIjazah(v);
      clearFieldError("no_ijazah");
    },
    errors,
    isMuhafizOrKoordinator,
    handleSubmit,
    handleStartEdit,
    initialName,
    initialPhone,
    initialBio,
    initialSpesialisasi,
    initialNoIjazah,
  };
}
