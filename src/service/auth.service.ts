/**
 * Service untuk operasi autentikasi dan akun pengguna/admin
 */

import apiClient from "@/lib/apiClient";
import { AuthUser, LoginCredentials, RegisterPayload } from "@/types/auth";
import { ApiResponse } from "@/types/api";

export interface AuthSuccessData {
  token: string;
  user: AuthUser;
}

export const authService = {
  /**
   * Login khusus Admin
   */
  loginAdmin: async (credentials: LoginCredentials) => {
    return apiClient.post<AuthSuccessData>("/auth/admin/login", credentials);
  },

  /**
   * Login Pengguna biasa
   */
  loginUser: async (credentials: LoginCredentials) => {
    return apiClient.post<AuthSuccessData>("/auth/login", credentials);
  },

  /**
   * Registrasi Pengguna baru
   */
  register: async (payload: RegisterPayload) => {
    return apiClient.post<{ user: AuthUser }>("/auth/register", payload);
  },

  /**
   * Ambil data profil user yang sedang login saat ini
   */
  getMe: async (): Promise<ApiResponse<{ user: AuthUser }>> => {
    return apiClient.get<{ user: AuthUser }>("/auth/me");
  },

  /**
   * Kirim kode OTP reset kata sandi ke email pengguna
   */
  forgotPassword: async (email: string) => {
    return apiClient.post<void>("/auth/forgot-password", { email });
  },

  /**
   * Verifikasi kode OTP reset kata sandi dan dapatkan resetToken
   */
  verifyResetOtp: async (email: string, otp: string) => {
    return apiClient.post<{ resetToken: string }>("/auth/verify-reset-otp", {
      email,
      otp,
    });
  },

  /**
   * Setel ulang kata sandi menggunakan resetToken
   */
  resetPassword: async (payload: {
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    return apiClient.post<void>("/auth/reset-password", payload);
  },
};

export default authService;
