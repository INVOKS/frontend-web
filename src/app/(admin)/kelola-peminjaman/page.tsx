"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import HeaderTabs from "./components/HeaderTabs";
import PeminjamanCard from "./components/PeminjamanCard";
import DetailBarangModal from "./components/DetailBarangModal";
import {
  JenisPeminjaman,
  Peminjaman,
  StatusPeminjaman,
  StatusPengembalianBarang,
} from "@/types/peminjaman";
import peminjamanService, {
  BookingSlotResponse,
  ItemBorrowingResponse,
  RoomBookingResponse,
} from "@/service/peminjaman.service";

const TABS: { label: string; value: JenisPeminjaman }[] = [
  { label: "RUANGAN", value: "ruangan" },
  { label: "BARANG", value: "barang" },
];

const STATUS_OPTIONS = [
  { value: "mendatang", label: "Mendatang" },
  { value: "selesai", label: "Selesai" },
];

// ─── Helper: Format tanggal & waktu dari slot backend ─────────────────────────
function formatDateDDMMYYYY(raw?: string): string {
  if (!raw) return "-";
  const datePart = raw.slice(0, 10); // YYYY-MM-DD
  const [y, m, d] = datePart.split("-");
  if (!y || !m || !d) return raw;
  return `${d}/${m}/${y}`;
}

function formatTimeHHMM(raw?: string): string {
  if (!raw) return "-";
  // Bisa berupa "2026-10-15T13:00:00+07:00" atau "2026-10-15 13:00:00" atau "13:00"
  const match = raw.match(/(\d{2}):(\d{2})/);
  if (!match) return raw;
  return `${match[1]}.${match[2]}`;
}

function extractSlotSchedule(slots?: BookingSlotResponse[]): {
  tanggalMulai: string;
  tanggalSelesai: string;
  waktuMulai: string;
  waktuSelesai: string;
} {
  if (!slots || slots.length === 0) {
    return {
      tanggalMulai: "-",
      tanggalSelesai: "-",
      waktuMulai: "-",
      waktuSelesai: "-",
    };
  }

  const first = slots[0];
  const last = slots[slots.length - 1];

  const firstStart = first.startAt || first.date;
  const lastEnd = last.endAt || last.date;

  const firstTimeRange = first.startAt
    ? `${formatTimeHHMM(first.startAt)} - ${formatTimeHHMM(first.endAt)}`
    : first.startTime && first.endTime
    ? `${formatTimeHHMM(first.startTime)} - ${formatTimeHHMM(first.endTime)}`
    : "-";

  const lastTimeRange = last.startAt
    ? `${formatTimeHHMM(last.startAt)} - ${formatTimeHHMM(last.endAt)}`
    : last.startTime && last.endTime
    ? `${formatTimeHHMM(last.startTime)} - ${formatTimeHHMM(last.endTime)}`
    : firstTimeRange;

  return {
    tanggalMulai: formatDateDDMMYYYY(firstStart),
    tanggalSelesai: formatDateDDMMYYYY(lastEnd),
    waktuMulai: firstTimeRange,
    waktuSelesai: lastTimeRange,
  };
}

function mapTimeStatusToUI(
  timeStatus?: string,
  rawStatus?: string
): StatusPeminjaman {
  if (rawStatus === "cancelled" || timeStatus === "cancelled") {
    return "dibatalkan";
  }
  if (rawStatus === "completed" || timeStatus === "completed") {
    return "selesai";
  }
  return "mendatang";
}

function mapRoomBookingFromBackend(b: RoomBookingResponse): Peminjaman {
  const schedule = extractSlotSchedule(b.slots);
  const floorLabel =
    b.room?.floor?.toLowerCase().includes("basement")
      ? "Basement"
      : b.room?.floor || "-";

  const capacityText =
    b.participantCount > 0
      ? `${b.participantCount} orang`
      : b.room?.capacityMax
      ? `${b.room.capacityMax} orang`
      : "-";

  return {
    id: `room-${b.id}`,
    backendId: b.id,
    bookingCode: b.bookingCode,
    namaPeminjam: b.user?.fullName || b.picName || "-",
    jenis: "ruangan",
    status: mapTimeStatusToUI(b.timeStatus, b.status),
    ...schedule,
    detailRuangan: {
      idRuangan: b.roomId,
      gedung: b.room?.building?.name || "-",
      ruang: b.room?.name || "-",
      lantai: floorLabel,
      kapasitas: capacityText,
      namaKegiatan: b.activityName || "-",
    },
  };
}

function mapItemBorrowingFromBackend(b: ItemBorrowingResponse): Peminjaman {
  const allSlots =
    b.slots && b.slots.length > 0
      ? b.slots
      : (b.units || []).flatMap((u) => u.slots || []);

  const sortedSlots = [...allSlots].sort((a, c) =>
    (a.startAt || "").localeCompare(c.startAt || "")
  );
  const schedule = extractSlotSchedule(sortedSlots);

  return {
    id: `item-${b.id}`,
    backendId: b.id,
    bookingCode: b.borrowingCode,
    namaPeminjam: b.user?.fullName || b.picName || "-",
    jenis: "barang",
    status: mapTimeStatusToUI(b.timeStatus, b.status),
    ...schedule,
    detailBarang: (b.units || []).map((u) => ({
      id: u.id,
      itemUnitId: u.itemUnitId,
      nama: u.item?.name || "Barang",
      kode: u.inventoryCode || u.unitCode || "-",
      gambar: u.item?.imageUrl || "/images/Barang E1.png",
      jumlah: 1,
      statusPengembalian:
        u.returnStatus === "returned" ? "dikembalikan" : "dipinjam",
    })),
  };
}

export default function KelolaPeminjamanPage() {
  const [activeTab, setActiveTab] = useState<JenisPeminjaman>("ruangan");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [peminjamanList, setPeminjamanList] = useState<Peminjaman[]>([]);
  const [selectedPeminjaman, setSelectedPeminjaman] =
    useState<Peminjaman | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchPeminjamanData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [roomRes, itemRes] = await Promise.all([
        peminjamanService.getAllRoomBookings(),
        peminjamanService.getAllItemBorrowings(),
      ]);

      const roomBookings = (roomRes.data || [])
        .map(mapRoomBookingFromBackend)
        .filter((item) => item.status !== "dibatalkan");

      const itemBorrowings = (itemRes.data || [])
        .map(mapItemBorrowingFromBackend)
        .filter((item) => item.status !== "dibatalkan");

      const combined = [...roomBookings, ...itemBorrowings];
      setPeminjamanList(combined);
      return combined;
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal memuat data peminjaman dari server.";
      setErrorMessage(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      void fetchPeminjamanData();
    });
  }, [fetchPeminjamanData]);

  const filteredData = useMemo(() => {
    return peminjamanList.filter((item) => {
      const matchJenis = item.jenis === activeTab;
      const matchStatus = filterStatus === "" || item.status === filterStatus;
      return matchJenis && matchStatus;
    });
  }, [peminjamanList, activeTab, filterStatus]);

  const handleTabChange = (tab: string) => {
    const found = TABS.find((t) => t.label === tab);
    if (found) {
      setActiveTab(found.value);
      setFilterStatus(""); // reset filter saat ganti tab
    }
  };

  const handleCardClick = (item: Peminjaman) => {
    if (item.jenis === "barang") {
      setSelectedPeminjaman(item);
      setIsModalOpen(true);
    }
  };

  const handleStatusChange = async (
    peminjamanId: string,
    itemIndex: number,
    newStatus: StatusPengembalianBarang
  ) => {
    const targetPeminjaman = peminjamanList.find((p) => p.id === peminjamanId);
    const targetItem = targetPeminjaman?.detailBarang?.[itemIndex];

    if (!targetPeminjaman?.backendId || !targetItem?.itemUnitId) {
      alert("Data unit peminjaman tidak lengkap.");
      return;
    }

    if (targetItem.statusPengembalian === newStatus) {
      return;
    }

    if (newStatus === "dipinjam") {
      const updateStatus = (p: Peminjaman): Peminjaman => {
        if (p.id !== peminjamanId || !p.detailBarang) return p;
        return {
          ...p,
          detailBarang: p.detailBarang.map((item, idx) =>
            idx === itemIndex ? { ...item, statusPengembalian: "dipinjam" } : item
          ),
        };
      };
      setPeminjamanList((prev) => prev.map(updateStatus));
      setSelectedPeminjaman((prev) => (prev ? updateStatus(prev) : prev));
      return;
    }

    setIsSubmitting(true);
    try {
      await peminjamanService.confirmItemReturn(targetPeminjaman.backendId, {
        units: [
          {
            itemUnitId: targetItem.itemUnitId,
            returnCondition: "good",
          },
        ],
      });

      const refreshed = await fetchPeminjamanData();
      if (refreshed) {
        const updatedSelected = refreshed.find((p) => p.id === peminjamanId);
        if (updatedSelected) {
          setSelectedPeminjaman(updatedSelected);
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengonfirmasi pengembalian barang.";
      if (msg.toLowerCase().includes("sudah dikembalikan")) {
        const updateStatus = (p: Peminjaman): Peminjaman => {
          if (p.id !== peminjamanId || !p.detailBarang) return p;
          return {
            ...p,
            detailBarang: p.detailBarang.map((item, idx) =>
              idx === itemIndex ? { ...item, statusPengembalian: "dikembalikan" } : item
            ),
          };
        };
        setPeminjamanList((prev) => prev.map(updateStatus));
        setSelectedPeminjaman((prev) => (prev ? updateStatus(prev) : prev));
        return;
      }
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-white flex flex-col">
      {/* ══ HEADER + FILTER (satu bar, sesuai header yang sudah ada) ══ */}
      <HeaderTabs
        tabs={TABS.map((t) => t.label)}
        active={TABS.find((t) => t.value === activeTab)?.label ?? "RUANGAN"}
        onChange={handleTabChange}
        filterValue={filterStatus}
        filterOptions={STATUS_OPTIONS}
        onFilterChange={setFilterStatus}
        filterPlaceholder="Pilih kategori"
      />

      {/* ══ GRID KARTU ══ */}
      <div className="flex-1 px-6 py-8">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="size-8 animate-spin rounded-full border-4 border-[#0672A6] border-t-transparent" />
              <p className="text-sm font-medium text-gray-500">
                Memuat data peminjaman...
              </p>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="mx-auto mt-6 max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-medium text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={fetchPeminjamanData}
              className="mt-4 rounded-lg bg-[#0672A6] px-5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              Coba Lagi
            </button>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
            Tidak ada data peminjaman.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredData.map((item) => (
              <PeminjamanCard
                key={item.id}
                data={item}
                onClick={() => handleCardClick(item)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ══ POP-UP DETAIL PEMINJAMAN BARANG ══ */}
      <DetailBarangModal
        open={isModalOpen}
        data={selectedPeminjaman}
        onClose={() => setIsModalOpen(false)}
        onStatusChange={handleStatusChange}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
