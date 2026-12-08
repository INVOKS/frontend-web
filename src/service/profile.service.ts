/**
 * Service untuk operasi Profil Admin/Pengguna
 */

import apiClient from "@/utils/apiClient";

export interface UserProfileData {
  id: number;
  role: "user" | "admin";
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: "male" | "female" | null;
  dateOfBirth: string | null;
  department: string | null;
  userType: string | null;
  academicId: string | null;
  phone: string | null;
  profileImageUrl: string | null;
  buildingId: number | null;
  building: {
    id: number;
    name: string;
  } | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  gender?: "male" | "female" | null;
  dateOfBirth?: string | null;
  department?: string | null;
  userType?: "student" | "lecturer" | "staff" | "general" | null;
  academicId?: string | null;
  buildingId?: number | null;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export const profileService = {
  /**
   * Mengambil data profil pengguna yang sedang login
   */
  getProfile: async () => {
    return apiClient.get<UserProfileData>("/profile");
  },

  /**
   * Memperbarui data profil pengguna (nama, buildingId, dll.)
   */
  updateProfile: async (payload: UpdateProfilePayload) => {
    return apiClient.patch<UserProfileData>("/profile", payload);
  },

  /**
   * Mengunggah dan memperbarui foto profil (avatar)
   */
  updateAvatar: async (file: File | Blob) => {
    const formData = new FormData();
    formData.append("avatar", file, file instanceof File ? file.name : "avatar.jpg");
    return apiClient.upload<UserProfileData>("/profile/avatar", formData, "PATCH");
  },

  /**
   * Mengubah kata sandi dengan verifikasi kata sandi saat ini
   */
  changePassword: async (payload: ChangePasswordPayload) => {
    return apiClient.patch<void>("/profile/password", payload);
  },
};

export default profileService;
