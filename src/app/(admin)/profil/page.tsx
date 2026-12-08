"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaArrowLeft } from "react-icons/fa";
import { getStoredUser } from "@/service/auth.service";
import profileService, { UserProfileData } from "@/service/profile.service";
import ruanganService from "@/service/ruangan.service";
import { getApiErrorMessage } from "@/utils/apiClient";
import ProfilePhoto from "./components/ProfilePhoto";
import ProfileForm, {
  AdminProfileData,
  BuildingOption,
} from "./components/ProfileForm";

type ToastState = {
  type: "success" | "error";
  message: string;
} | null;

export default function ProfilPage() {
  const router = useRouter();

  const [profilePhoto, setProfilePhoto] = useState<string>("/images/avatar.jpg");
  const [profileData, setProfileData] = useState<AdminProfileData>({
    namaDepan: "",
    namaBelakang: "",
    email: "",
    buildingId: null,
    cabangVokasi: "Veteran",
  });
  const [buildingOptions, setBuildingOptions] = useState<BuildingOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const syncStoredUser = useCallback((profile: UserProfileData) => {
    try {
      const currentUser = getStoredUser();
      localStorage.setItem(
        "invoks_auth_user",
        JSON.stringify({
          ...(currentUser || {}),
          id: profile.id,
          role: profile.role,
          fullName: profile.fullName,
          namaLengkap: profile.fullName,
          email: profile.email,
          profileImageUrl: profile.profileImageUrl,
          foto: profile.profileImageUrl,
          buildingId: profile.buildingId,
          gedungId: profile.buildingId,
        })
      );
    } catch (e) {
      console.error("Gagal sinkronisasi user:", e);
    }
  }, []);

  const applyProfileToState = useCallback(
    (profile: UserProfileData, buildings: BuildingOption[] = []) => {
      const matchedBuilding =
        profile.building ||
        buildings.find((b) => b.id === profile.buildingId) ||
        null;

      const matchedName = (matchedBuilding?.name || "").trim().toLowerCase();
      const cabangLabel = matchedName === "dieng" ? "Dieng" : "Veteran";

      setProfileData({
        namaDepan: profile.firstName || "",
        namaBelakang: profile.lastName || "",
        email: profile.email || "",
        buildingId: profile.buildingId ?? null,
        cabangVokasi: cabangLabel,
      });
      setProfilePhoto(profile.profileImageUrl || "/images/avatar.jpg");
    },
    []
  );

  // Ambil data profil terbaru dari backend & daftar gedung/cabang
  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      // Fallback cepat dari sesi lokal selagi menunggu response backend
      const cachedUser = getStoredUser();
      if (cachedUser && isMounted) {
        const parts = (cachedUser.fullName || cachedUser.namaLengkap || "")
          .trim()
          .split(/\s+/);
        setProfileData({
          namaDepan: parts[0] || "",
          namaBelakang: parts.slice(1).join(" ") || "",
          email: cachedUser.email || "",
          buildingId: cachedUser.buildingId ?? cachedUser.gedungId ?? null,
          cabangVokasi: "Veteran",
        });
        const cachedPhoto = cachedUser.profileImageUrl || cachedUser.foto;
        if (cachedPhoto) setProfilePhoto(cachedPhoto);
      }

      try {
        const [profileRes, buildingsRes] = await Promise.allSettled([
          profileService.getProfile(),
          ruanganService.getBuildings(),
        ]);

        if (!isMounted) return;

        let loadedBuildings: BuildingOption[] = [];
        if (buildingsRes.status === "fulfilled" && buildingsRes.value.data) {
          loadedBuildings = buildingsRes.value.data
            .filter((b) => b.isActive !== false)
            .map((b) => ({ id: b.id, name: b.name }));
          setBuildingOptions(loadedBuildings);
        }

        if (profileRes.status === "fulfilled" && profileRes.value.data) {
          const profile = profileRes.value.data;
          applyProfileToState(profile, loadedBuildings);
          syncStoredUser(profile);
        } else if (profileRes.status === "rejected") {
          showToast(
            "error",
            getApiErrorMessage(profileRes.reason, "Gagal memuat data profil dari server.")
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [applyProfileToState, showToast, syncStoredUser]);

  const handlePhotoChange = async (file: Blob, previewUrl: string) => {
    setIsUploadingPhoto(true);
    try {
      const res = await profileService.updateAvatar(file);
      if (res.data) {
        setProfilePhoto(res.data.profileImageUrl || previewUrl);
        syncStoredUser(res.data);
      } else {
        setProfilePhoto(previewUrl);
      }
      showToast("success", res.message || "Foto profil berhasil diperbarui!");
    } catch (err: unknown) {
      showToast(
        "error",
        getApiErrorMessage(err, "Gagal mengunggah foto profil ke server.")
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (updated: AdminProfileData): Promise<boolean> => {
    const fullName = [updated.namaDepan, updated.namaBelakang]
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!fullName) {
      showToast("error", "Nama depan tidak boleh kosong.");
      return false;
    }

    setIsSaving(true);
    try {
      const res = await profileService.updateProfile({
        fullName,
        firstName: updated.namaDepan,
        lastName: updated.namaBelakang,
        buildingId: updated.buildingId,
      });

      if (res.data) {
        applyProfileToState(res.data, buildingOptions);
        syncStoredUser(res.data);
      } else {
        setProfileData(updated);
      }

      showToast("success", res.message || "Data akun berhasil disimpan!");
      return true;
    } catch (err: unknown) {
      showToast(
        "error",
        getApiErrorMessage(err, "Gagal menyimpan perubahan profil.")
      );
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* ══ HEADER PUTIH (konsisten dgn halaman lain) ══ */}
      <header className="h-[64px] bg-white border-b border-gray-200 flex items-center justify-between px-6 select-none shadow-sm">
        {/* Tombol kembali + judul */}
        <button
          type="button"
          onClick={() => router.back()}
          className="group flex items-center gap-3 text-black transition hover:opacity-75 cursor-pointer focus:outline-none"
        >
          <FaArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
          <h1 className="text-base font-bold tracking-tight text-gray-800">
            Informasi Akun
          </h1>
        </button>

        {/* Admin Text tanpa foto */}
        <span className="text-sm text-[#213F6B] whitespace-nowrap">
          Hallo, <strong className="font-bold">Admin INVOKS</strong>
        </span>
      </header>

      {/* Toast Notifikasi */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 rounded-lg px-5 py-3 text-sm font-semibold text-white shadow-lg animate-fadeIn ${
            toast.type === "error" ? "bg-red-600" : "bg-emerald-600"
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* ══ KARTU PROFIL ══ */}
      <div className="mt-8 mx-auto w-[92%] max-w-[1100px]">
        <div className="rounded-[28px] border border-gray-100 bg-white p-8 sm:p-12 shadow-xl transition-all">
          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="size-8 animate-spin rounded-full border-4 border-[#006199] border-t-transparent" />
                <p className="text-sm font-medium text-gray-500">
                  Memuat data profil...
                </p>
              </div>
            </div>
          ) : (
            <>
              <ProfilePhoto
                currentPhoto={profilePhoto}
                onPhotoChange={handlePhotoChange}
                isUploading={isUploadingPhoto}
              />
              <ProfileForm
                key={`${profileData.namaDepan}-${profileData.namaBelakang}-${profileData.email}-${profileData.buildingId ?? ""}-${profileData.cabangVokasi}`}
                initialData={profileData}
                buildingOptions={buildingOptions}
                isSaving={isSaving}
                onSave={handleSaveProfile}
                onOpenChangePassword={() => router.push("/profil/ubah-kata-sandi")}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
