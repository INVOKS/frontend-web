/**
 * Service untuk operasi Kelola Peminjaman (Ruangan & Barang)
 */

import apiClient from "@/utils/apiClient";
import { RoomBookingPayload, ItemBorrowingPayload } from "@/types/peminjaman";

export interface BookingSlotResponse {
  id?: number;
  date?: string;
  startTime?: string;
  endTime?: string;
  startAt?: string;
  endAt?: string;
  timeStatus?: "upcoming" | "ongoing" | "completed" | "cancelled";
}

export interface RoomBookingResponse {
  id: number;
  bookingCode: string;
  userId: number;
  roomId: number;
  activityName: string;
  activityDescription?: string;
  organizer: string;
  participantCount: number;
  picName: string;
  picPhone: string;
  status: "booked" | "cancelled";
  timeStatus?: "upcoming" | "ongoing" | "completed" | "cancelled";
  createdAt: string;
  user?: {
    id: number;
    fullName: string;
    email: string;
    phone?: string;
  } | null;
  room?: {
    id: number;
    name: string;
    floor: string;
    capacityMin?: number;
    capacityMax?: number;
    building?: {
      id?: number;
      name: string;
      code?: string;
    } | null;
  } | null;
  slots?: BookingSlotResponse[];
}

export interface ItemBorrowingUnitResponse {
  id: number;
  itemBorrowingId?: number;
  itemUnitId: number;
  inventoryCode: string;
  unitCode?: string;
  returnStatus?: "borrowed" | "returned";
  isOverdue?: boolean;
  returnedAt?: string | null;
  item?: {
    id: number;
    name: string;
    imageUrl: string;
  } | null;
  slots?: BookingSlotResponse[];
}

export interface ItemBorrowingResponse {
  id: number;
  borrowingCode: string;
  userId: number;
  activityName: string;
  picName: string;
  picPhone: string;
  status: "booked" | "completed" | "cancelled";
  timeStatus?: "upcoming" | "ongoing" | "completed" | "cancelled";
  completedAt?: string | null;
  createdAt: string;
  user?: {
    id: number;
    fullName: string;
    email: string;
    phone?: string;
  } | null;
  units?: ItemBorrowingUnitResponse[];
  slots?: BookingSlotResponse[];
}

export interface ReturnUnitItemPayload {
  itemUnitId: number;
  returnCondition?: "good" | "damaged" | "maintenance";
  returnNotes?: string | null;
}

export interface ReturnItemPayload {
  units: ReturnUnitItemPayload[];
}

export const peminjamanService = {
  // ─── Peminjaman Ruangan ───────────────────────────────────────────────────

  /**
   * Mengambil semua daftar booking ruangan (Khusus Admin)
   */
  getAllRoomBookings: async () => {
    return apiClient.get<RoomBookingResponse[]>("/room-bookings");
  },

  /**
   * Mengambil daftar booking ruangan milik user yang sedang login
   */
  getMyRoomBookings: async () => {
    return apiClient.get<RoomBookingResponse[]>("/room-bookings/me");
  },

  /**
   * Mengambil detail 1 booking ruangan
   */
  getRoomBookingDetail: async (id: number | string) => {
    return apiClient.get<RoomBookingResponse>(`/room-bookings/${id}`);
  },

  /**
   * Mengajukan booking ruangan baru
   */
  createRoomBooking: async (payload: RoomBookingPayload) => {
    return apiClient.post<RoomBookingResponse>("/room-bookings", payload);
  },

  // ─── Peminjaman Barang ────────────────────────────────────────────────────

  /**
   * Mengambil semua daftar peminjaman barang (Khusus Admin)
   */
  getAllItemBorrowings: async () => {
    return apiClient.get<ItemBorrowingResponse[]>("/item-borrowings");
  },

  /**
   * Mengambil daftar peminjaman barang milik user yang sedang login
   */
  getMyItemBorrowings: async () => {
    return apiClient.get<ItemBorrowingResponse[]>("/item-borrowings/me");
  },

  /**
   * Mengambil detail 1 peminjaman barang
   */
  getItemBorrowingDetail: async (id: number | string) => {
    return apiClient.get<ItemBorrowingResponse>(`/item-borrowings/${id}`);
  },

  /**
   * Mengajukan peminjaman barang baru
   */
  createItemBorrowing: async (payload: ItemBorrowingPayload) => {
    return apiClient.post<ItemBorrowingResponse>("/item-borrowings", payload);
  },

  /**
   * Konfirmasi pengembalian unit barang oleh Admin
   */
  confirmItemReturn: async (
    borrowingId: number | string,
    payload: ReturnItemPayload
  ) => {
    return apiClient.patch<{ message: string }>(
      `/item-borrowings/${borrowingId}/return`,
      payload
    );
  },
};

export default peminjamanService;
