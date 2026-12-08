/**
 * Standar respon umum dari API Backend untuk HTTP response
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string> | string[];
}

