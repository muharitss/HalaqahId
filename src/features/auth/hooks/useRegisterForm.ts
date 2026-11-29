import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { registerAdminSchema, type RegisterFormValues } from "../validation/auth.schema";
import { useRegisterAdmin } from "../api/mutations/useRegisterAdmin";
import { authService } from "../api/services/authService";
import { getErrorMessage } from "@/utils/error";

const slugify = (val: string) =>
  val
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export function useRegisterForm() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [isSlugEdited, setIsSlugEdited] = useState(false);
  const [slugStatus, setSlugStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [emailStatus, setEmailStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");

  const registerMutation = useRegisterAdmin();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerAdminSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      nama_sekolah: "",
      slug: "",
      alamat: "",
    },
  });

  const namaSekolah = form.watch("nama_sekolah");
  const slug = form.watch("slug");
  const email = form.watch("email");

  // Auto-generate slug from nama_sekolah unless manually modified
  useEffect(() => {
    if (!isSlugEdited) {
      const autoSlug = slugify(namaSekolah || "");
      form.setValue("slug", autoSlug, { shouldValidate: autoSlug.length >= 3 });
    }
  }, [namaSekolah, isSlugEdited, form]);

  // Debounced live slug check
  useEffect(() => {
    if (!slug || slug.length < 3 || !/^[a-z0-9-]+$/.test(slug)) {
      setSlugStatus("idle");
      return;
    }
    setSlugStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await authService.checkSlugAvailability(slug);
        setSlugStatus(res.data?.available ? "available" : "taken");
      } catch {
        setSlugStatus("idle");
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [slug]);

  // Debounced live email check
  useEffect(() => {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailStatus("idle");
      return;
    }
    setEmailStatus("checking");
    const timer = setTimeout(async () => {
      try {
        const res = await authService.checkEmailAvailability(email);
        setEmailStatus(res.data?.available ? "available" : "taken");
      } catch {
        setEmailStatus("idle");
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [email]);

  const onSubmit = async (data: RegisterFormValues) => {
    if (slugStatus === "taken") {
      form.setError("slug", { message: "Slug sudah digunakan, silakan pilih slug lain" });
      return;
    }
    if (emailStatus === "taken") {
      form.setError("email", { message: "Email sudah terdaftar" });
      return;
    }

    try {
      const payload = {
        nama_tenant: data.nama_sekolah,
        nama_sekolah: data.nama_sekolah,
        slug: data.slug.trim().toLowerCase(),
        name: data.name,
        email_admin: data.email,
        password: data.password,
        alamat: data.alamat,
      };

      const res = await registerMutation.mutateAsync(payload);
      try {
        localStorage.setItem("tenant_slug", res.data?.tenant?.slug || payload.slug);
      } catch {}
      toast.success(res.message || "Pendaftaran lembaga berhasil!");
      setShowSuccessDialog(true);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Pendaftaran gagal. Silakan coba lagi."));
    }
  };

  return {
    register: form.register,
    handleSubmit: form.handleSubmit,
    errors: form.formState.errors,
    isLoading: registerMutation.isPending,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    showSuccessDialog,
    setShowSuccessDialog,
    slugStatus,
    emailStatus,
    onSlugChange: () => setIsSlugEdited(true),
    registeredSlug: slug,
    onSubmit,
    navigate,
  };
}
