/**
 * Tipe data untuk Manajemen Barang, Inventaris, dan Kategori
 */

export type KategoriBarang = "ELEKTRONIK" | "FURNITUR" | string;

export interface ItemCategory {
  id: number;
  name: string;
  slug?: string;
  code?: string;
  description?: string;
  isActive?: boolean;
}

export interface BarangUnitInfo {
  id?: number;
  inventoryCode: string;
  condition?: "good" | "damaged" | "maintenance";
  isActive?: boolean;
  notes?: string | null;
}

export interface Barang {
  id: string | number;
  nama: string;
  kategori: KategoriBarang;
  categoryId?: number;
  gambar: string;
  imageUrl?: string;
  kodeBarang: string;
  kodeList?: string[];
  units?: BarangUnitInfo[];
  detail: string;
  spesifikasi: string[];
  stokTersedia?: number;
  totalStok?: number;
  borrowedNowUnits?: number;
  availableNowUnits?: number;
  isActive?: boolean;
}

