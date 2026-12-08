/**
 * Service untuk operasi data Barang, Kategori, dan Unit Barang
 */

import apiClient from "@/utils/apiClient";
import { ItemCategory } from "@/types/barang";

// ─── Tipe response backend untuk 1 unit fisik barang ─────────────────────────
export interface ItemUnitBackend {
  id: number;
  itemId: number;
  inventoryCode: string; // Nama field di backend adalah inventoryCode, bukan unitCode
  condition: "good" | "damaged" | "maintenance";
  isActive: boolean;
  notes?: string | null;
}

// ─── Tipe response backend untuk 1 barang (dari GET /api/items dan GET /api/items/:id) ─
export interface ItemResponseData {
  id: number;
  categoryId: number;
  name: string;
  description?: string | null;
  specifications?: Record<string, unknown> | null;
  imageUrl: string;
  imagePublicId?: string;
  isActive: boolean;
  category?: ItemCategory | null;
  // Dari list endpoint: hanya count-nya
  totalUnits?: number;
  availableUnits?: number;
  borrowedNowUnits?: number;
  availableNowUnits?: number;
  // Dari detail endpoint: array lengkap unit
  units?: ItemUnitBackend[];
}

// ─── Query params untuk filter list barang ────────────────────────────────────
export interface ItemQueryParams {
  categoryId?: number;
  q?: string;          // Backend pakai "q" bukan "search"
  includeInactive?: boolean;
}

// ─── Payload tambah unit fisik baru ───────────────────────────────────────────
export interface AddUnitPayload {
  inventoryCode: string;
  condition?: "good" | "damaged" | "maintenance";
  notes?: string;
}

export const barangService = {
  /**
   * Mengambil semua daftar barang
   * Query: ?categoryId=&q=&includeInactive=true
   */
  getItems: async (params?: ItemQueryParams) => {
    return apiClient.get<ItemResponseData[]>("/items", {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Mengambil detail 1 barang berdasarkan ID (termasuk array units lengkap)
   */
  getItemById: async (id: number | string) => {
    return apiClient.get<ItemResponseData>(`/items/${id}`);
  },

  /**
   * Menambah barang baru
   * Body: FormData — field: categoryId, name, description, specifications (JSON string), units (JSON string array), image (file)
   */
  createItem: async (formData: FormData) => {
    return apiClient.upload<ItemResponseData>("/items", formData, "POST");
  },

  /**
   * Mengupdate data barang (tanpa ganti foto)
   * Body: JSON — field: name, description, specifications, categoryId
   */
  updateItemData: async (id: number | string, data: object) => {
    return apiClient.put<ItemResponseData>(`/items/${id}`, data);
  },

  /**
   * Mengupdate data barang sekaligus ganti foto
   * Body: FormData — field: name, description, specifications, image (file)
   */
  updateItemWithImage: async (id: number | string, formData: FormData) => {
    return apiClient.upload<ItemResponseData>(`/items/${id}`, formData, "PUT");
  },

  /**
   * Mengarsipkan barang (nonaktifkan)
   */
  archiveItem: async (id: number | string) => {
    return apiClient.patch<{ message: string }>(`/items/${id}/archive`);
  },

  /**
   * Mengaktifkan kembali barang yang diarsipkan
   */
  unarchiveItem: async (id: number | string) => {
    return apiClient.patch<{ message: string }>(`/items/${id}/unarchive`);
  },

  /**
   * Mengambil daftar master kategori barang
   */
  getCategories: async () => {
    return apiClient.get<ItemCategory[]>("/item-categories");
  },

  /**
   * Menambahkan unit fisik ke barang tertentu
   * Body: { units: [{ inventoryCode, condition?, notes? }] }
   */
  addUnitsToItem: async (itemId: number | string, units: AddUnitPayload[]) => {
    return apiClient.post<{ message: string }>(`/items/${itemId}/units`, { units });
  },

  /**
   * Mengupdate status/kondisi/catatan unit fisik barang
   */
  updateUnit: async (
    unitId: number | string,
    data: {
      condition?: "good" | "damaged" | "maintenance";
      isActive?: boolean;
      notes?: string | null;
    }
  ) => {
    return apiClient.put<ItemUnitBackend>(`/item-units/${unitId}`, data);
  },
};

export default barangService;
