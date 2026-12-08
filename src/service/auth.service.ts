/**
 * Service untuk operasi autentikasi dan akun pengguna/admin
 */

import apiClient, { API_BASE_URL } from "@/utils/apiClient";
import {
  getStoredToken,
  getStoredUser,
  saveSession,
  clearSession,
} from "@/utils/session";
import {
  AuthResponse,
  AuthUser,
  LoginCredentials,
} from "@/types/auth";

export { getStoredToken, getStoredUser, saveSession, clearSession };
export type { AuthUser, AuthResponse };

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

export async function loginAdmin(credentials: {
  email: string;
  password: string;
  ingatSaya?: boolean;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/auth/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(credentials),
  });

  const data: AuthResponse = await res.json();
  if (res.ok && data.success && data.data?.token && data.data.user) {
    saveSession(data.data.token, data.data.user, credentials.ingatSaya);
  }
  return data;
}

export async function getProfile(token?: string): Promise<AuthResponse> {
  const activeToken = token || getStoredToken();
  if (!activeToken) {
    return {
      success: false,
      message: "Tidak ada token yang tersimpan",
    };
  }

  const res = await fetch(`${API_BASE_URL}/auth/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${activeToken}`,
      Accept: "application/json",
    },
  });

  const data: AuthResponse = await res.json();
  if (res.ok && data.success && data.data?.user) {
    if (typeof window !== "undefined") {
      localStorage.setItem("invoks_auth_user", JSON.stringify(data.data.user));
    }
  }
  return data;
}

export function logout(): void {
  clearSession();
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}

export default authService;
