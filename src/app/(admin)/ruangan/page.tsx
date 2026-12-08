"use client";

import { useState, useEffect, useCallback } from "react";
import RoomCard from "./components/RoomCard";
import RoomDetailModal from "./components/RoomDetailModal";
import RoomEditModal from "./components/RoomEditModal";
import RoomAddModal from "./components/RoomAddModal";
import { FaPlus } from "react-icons/fa";
import HeaderTabs from "./components/HeaderTabs";
import { Building, Facility, Floor, Ruangan } from "@/types/ruangan";
import ruanganService, {
  BuildingBackendData,
  RoomBackendData,
} from "@/service/ruangan.service";

// ─── Helper: Urutkan rooms secara natural berdasarkan nama (B01, B02, …) ──────
function sortRooms(rooms: Ruangan[]): Ruangan[] {
  return [...rooms].sort((a, b) => {
    const nameA = (a.nama || a.name || "").toLowerCase();
    const nameB = (b.nama || b.name || "").toLowerCase();
    return nameA.localeCompare(nameB, undefined, { numeric: true, sensitivity: "base" });
  });
}

// ─── Helper: Normalisasi ID & Label lantai ────────────────────────────────────
function normalizeFloor(rawFloor: string): { id: string; label: string; display: string | number } {
  const trimmed = String(rawFloor || "1").trim();
  if (trimmed.toLowerCase().includes("basement")) {
    return { id: "basement", label: "Basement", display: "Basement" };
  }
  if (trimmed.toLowerCase().includes("rooftop")) {
    return { id: "rooftop", label: "Rooftop", display: "Rooftop" };
  }
  const num = Number(trimmed);
  return {
    id: trimmed,
    label: `Lantai ${trimmed}`,
    display: !isNaN(num) && trimmed !== "" ? num : trimmed,
  };
}

// ─── Helper: Konversi RoomBackendData -> Ruangan (tipe UI) ────────────────────
function mapRoomFromBackend(room: RoomBackendData): Ruangan {
  const floorInfo = normalizeFloor(room.floor);
  const fasilitasNames = (room.roomFacilities || [])
    .map((rf) => rf.facility?.name)
    .filter((name): name is string => Boolean(name));

  return {
    id: room.id,
    nama: room.name,
    name: room.name,
    roomCode: room.roomCode,
    gedung: room.building?.name || "",
    buildingId: room.buildingId,
    lantai: floorInfo.display,
    floor: room.floor,
    kapasitas: room.capacityMax,
    min: room.capacityMin,
    max: room.capacityMax,
    gambar: room.imageUrl || "/images/ruang1.jpg",
    imageUrl: room.imageUrl || "/images/ruang1.jpg",
    deskripsi: room.description || "",
    description: room.description || "",
    fasilitas: fasilitasNames,
    status: room.status,
    isActive: room.isActive,
  };
}

// ─── Helper: Kelompokkan Rooms ke dalam Building[] & Floor[] ──────────────────
function mapBuildingsAndRooms(
  buildingsData: BuildingBackendData[],
  roomsData: RoomBackendData[],
  showArchived: boolean
): Building[] {
  return buildingsData.map((b) => {
    const roomsInBuilding = roomsData
      .filter(
        (r) =>
          r.buildingId === b.id &&
          (showArchived ? r.isActive === false : r.isActive !== false)
      )
      .map(mapRoomFromBackend);

    const floorMap = new Map<string, Floor>();
    for (const room of roomsInBuilding) {
      const floorInfo = normalizeFloor(String(room.lantai));
      const existing = floorMap.get(floorInfo.id);
      if (existing) {
        existing.rooms.push(room);
      } else {
        floorMap.set(floorInfo.id, {
          id: floorInfo.id,
          label: floorInfo.label,
          rooms: [room],
        });
      }
    }

    const sortedFloors = Array.from(floorMap.values())
      .map((floor) => ({
        ...floor,
        rooms: sortRooms(floor.rooms),
      }))
      .sort((a, bFloor) => {
        if (a.id === "basement") return -1;
        if (bFloor.id === "basement") return 1;
        if (a.id === "rooftop") return 1;
        if (bFloor.id === "rooftop") return -1;
        return Number(a.id) - Number(bFloor.id);
      });

    return {
      id: b.id,
      name: b.name,
      code: b.code,
      floors: sortedFloors,
    };
  });
}

export default function RuanganPage() {
  const [buildingList, setBuildingList] = useState<Building[]>([]);
  const [facilityMaster, setFacilityMaster] = useState<Facility[]>([]);
  const [building, setBuilding] = useState<string>("");
  const [selectedFloor, setSelectedFloor] = useState<string>("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showArchived, setShowArchived] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Hanya satu modal detail/edit aktif dalam satu waktu
  const [modalState, setModalState] = useState<{
    type: "detail" | "edit";
    room: Ruangan;
  } | null>(null);

  // Ambil data gedung, ruangan, dan master fasilitas dari backend
  const fetchRuanganData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [buildingsRes, roomsRes, facilitiesRes] = await Promise.all([
        ruanganService.getBuildings(),
        ruanganService.getRooms(
          showArchived ? { includeInactive: true } : undefined
        ),
        ruanganService.getFacilities(),
      ]);

      const buildingsData = buildingsRes.data || [];
      const roomsData = roomsRes.data || [];
      const facilitiesData = facilitiesRes.data || [];

      const mapped = mapBuildingsAndRooms(buildingsData, roomsData, showArchived);
      setBuildingList(mapped);
      setFacilityMaster(facilitiesData);

      setBuilding((prev) => {
        if (prev && mapped.some((b) => b.name === prev)) return prev;
        return mapped[0]?.name || "";
      });

      return mapped;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat data ruangan dari server.";
      setErrorMessage(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    Promise.resolve().then(() => {
      void fetchRuanganData();
    });
  }, [fetchRuanganData]);

  // Helper: cocokkan nama fasilitas teks -> ID master fasilitas (buat baru jika belum ada)
  const syncRoomFacilities = async (roomId: number | string, facilityNames: string[]) => {
    const cleanNames = Array.from(
      new Set(facilityNames.map((n) => n.trim()).filter((n) => n.length >= 2))
    );

    const currentMaster = [...facilityMaster];
    const resolvedFacilities: Array<{ facilityId: number; quantity: number }> = [];

    for (const name of cleanNames) {
      let found = currentMaster.find(
        (f) => f.name.toLowerCase() === name.toLowerCase()
      );
      if (!found) {
        const createdRes = await ruanganService.createFacility({ name });
        if (createdRes.data) {
          found = createdRes.data;
          currentMaster.push(found);
        }
      }
      if (found) {
        resolvedFacilities.push({ facilityId: found.id, quantity: 1 });
      }
    }

    setFacilityMaster(currentMaster);
    await ruanganService.setRoomFacilities(roomId, resolvedFacilities);
  };

  const activeBuilding =
    buildingList.find((item) => item.name === building) ?? buildingList[0];

  const visibleFloors = activeBuilding
    ? selectedFloor
      ? activeBuilding.floors.filter((floor) => floor.id === selectedFloor)
      : activeBuilding.floors
    : [];

  // Ganti gedung dan reset filter lantai
  const handleBuildingChange = (name: string) => {
    setBuilding(name);
    setSelectedFloor("");
  };

  // Klik card ruangan -> buka modal detail
  const handleCardClick = (room: Ruangan) => {
    setModalState({
      type: "detail",
      room,
    });
  };

  // Dari modal detail -> edit
  const handleEditFromDetail = (room: Ruangan) => {
    setModalState({
      type: "edit",
      room,
    });
  };

  // Tutup modal edit -> kembali ke detail
  const handleCloseEdit = () => {
    if (modalState?.room) {
      setModalState({
        type: "detail",
        room: modalState.room,
      });
    } else {
      setModalState(null);
    }
  };

  const handleCloseDetail = () => {
    setModalState(null);
  };

  // Tambah ruangan ke backend
  const handleAddRoom = async (newRoom: Ruangan, fotoFile?: File | null) => {
    if (!activeBuilding?.id) {
      alert("Gedung tidak ditemukan.");
      return;
    }
    if (!fotoFile) {
      alert("Foto utama ruangan wajib diunggah.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("buildingId", String(activeBuilding.id));
      formData.append(
        "roomCode",
        (newRoom.roomCode || newRoom.nama)
          .trim()
          .toUpperCase()
          .replace(/\s+/g, "-")
          .slice(0, 50)
      );
      formData.append("name", newRoom.nama.trim());
      formData.append("floor", String(newRoom.lantai));
      formData.append("capacityMin", String(newRoom.min));
      formData.append("capacityMax", String(newRoom.max));
      if (newRoom.deskripsi) {
        formData.append("description", newRoom.deskripsi.trim());
      }
      formData.append("image", fotoFile);

      const createdRes = await ruanganService.createRoom(formData);
      const createdId = createdRes.data?.id;

      if (createdId && newRoom.fasilitas.length > 0) {
        await syncRoomFacilities(createdId, newRoom.fasilitas);
      }

      await fetchRuanganData();
      setIsAddModalOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menambahkan ruangan.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Simpan hasil edit ruangan ke backend
  const handleSaveRoom = async (updatedRoom: Ruangan, gambarFile?: File | null) => {
    setIsSubmitting(true);
    try {
      if (gambarFile) {
        const formData = new FormData();
        formData.append("name", updatedRoom.nama.trim());
        formData.append("floor", String(updatedRoom.lantai));
        formData.append("capacityMin", String(updatedRoom.min));
        formData.append("capacityMax", String(updatedRoom.max));
        formData.append("description", updatedRoom.deskripsi.trim());
        formData.append("image", gambarFile);
        await ruanganService.updateRoom(updatedRoom.id, formData);
      } else {
        await ruanganService.updateRoom(updatedRoom.id, {
          name: updatedRoom.nama.trim(),
          floor: String(updatedRoom.lantai),
          capacityMin: updatedRoom.min,
          capacityMax: updatedRoom.max,
          description: updatedRoom.deskripsi.trim(),
        });
      }

      await syncRoomFacilities(updatedRoom.id, updatedRoom.fasilitas);

      const refreshed = await fetchRuanganData();
      const freshRoom = refreshed
        ?.flatMap((b) => b.floors)
        .flatMap((f) => f.rooms)
        .find((r) => String(r.id) === String(updatedRoom.id));

      setModalState({
        type: "detail",
        room: freshRoom || updatedRoom,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui data ruangan.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Arsipkan ruangan di backend
  const handleDeleteRoom = async (room: Ruangan) => {
    setIsSubmitting(true);
    try {
      await ruanganService.archiveRoom(room.id);
      await fetchRuanganData();
      setModalState(null);
      setToastMessage(`Ruangan "${room.nama || room.name}" berhasil diarsipkan.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengarsipkan ruangan.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Aktifkan kembali ruangan dari arsip
  const handleUnarchiveRoom = async (room: Ruangan) => {
    setIsSubmitting(true);
    try {
      await ruanganService.unarchiveRoom(room.id);
      await fetchRuanganData();
      setModalState(null);
      setToastMessage(
        `Ruangan "${room.nama || room.name}" berhasil diaktifkan kembali.`
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengaktifkan kembali ruangan.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-white pb-24">
      {/* ══ HEADER GEDUNG + FILTER LANTAI ══ */}
      <HeaderTabs
        tabs={buildingList.map((b) => b.name)}
        active={building}
        onChange={handleBuildingChange}
        floorOptions={[
          { value: "", label: "Semua Lantai" },
          ...(activeBuilding?.floors.map((f) => ({ value: f.id, label: f.label })) || []),
        ]}
        selectedFloor={selectedFloor}
        onFloorChange={setSelectedFloor}
        showArchived={showArchived}
        onToggleArchived={() => {
          setSelectedFloor("");
          setShowArchived((prev) => !prev);
        }}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-6 z-50 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}

      {/* =====================================================
          STATUS LOADING / ERROR / LIST LANTAI
      ===================================================== */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="size-8 animate-spin rounded-full border-4 border-[#0672A6] border-t-transparent" />
          <p className="text-sm font-medium text-gray-500">Memuat data ruangan...</p>
        </div>
      ) : errorMessage ? (
        <div className="flex flex-col items-center justify-center py-24 px-6 text-center gap-4">
          <p className="text-sm font-medium text-red-600">{errorMessage}</p>
          <button
            type="button"
            onClick={fetchRuanganData}
            className="rounded-lg bg-[#0672A6] px-5 py-2 text-sm font-semibold text-white hover:brightness-110 transition cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : visibleFloors.length === 0 ? (
        <div className="py-24 text-center text-sm text-gray-500">
          {showArchived ? (
            <>Belum ada ruangan yang diarsipkan di {building || "gedung ini"}.</>
          ) : (
            <>
              Belum ada ruangan di {building || "gedung ini"}. Klik tombol{" "}
              <strong>+</strong> untuk menambahkan.
            </>
          )}
        </div>
      ) : (
        <div
          key={`${building}-${selectedFloor}`}
          className="flex flex-col animate-fadeIn"
        >
          {visibleFloors.map((floorData) => (
            <section key={floorData.id} className="w-full">
              {/* Banner lantai */}
              <div
                className="
                  flex
                  h-[32px]
                  w-full
                  items-center
                  justify-center
                  bg-[#FFC400]
                  text-sm
                  font-bold
                  text-black
                "
              >
                {floorData.label}
              </div>

              {/* Grid kartu ruangan */}
              <div
                className="
                  grid
                  grid-cols-2
                  gap-6
                  px-6
                  py-6
                  sm:grid-cols-3
                  lg:grid-cols-5
                  lg:gap-7
                  lg:px-10
                "
              >
                {floorData.rooms.map((room) => (
                  <RoomCard
                    key={room.id || room.name}
                    name={room.nama || room.name || ""}
                    capacityMin={room.min}
                    capacityMax={room.max}
                    imageUrl={room.gambar || room.imageUrl}
                    isArchived={room.isActive === false}
                    onClick={() => handleCardClick(room)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Overlay indikator saat sedang menyimpan ke server */}
      {isSubmitting && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/30 backdrop-blur-[1px]">
          <div className="rounded-xl bg-white px-6 py-4 shadow-xl flex items-center gap-3">
            <div className="size-5 animate-spin rounded-full border-3 border-[#0672A6] border-t-transparent" />
            <span className="text-sm font-semibold text-gray-700">Menyimpan perubahan...</span>
          </div>
        </div>
      )}

      {/* =====================================================
          TOMBOL TAMBAH
      ===================================================== */}
      <button
        type="button"
        onClick={() => setIsAddModalOpen(true)}
        aria-label="Tambah ruangan"
        className="
          fixed
          bottom-8
          right-8
          z-30
          flex
          size-[56px]
          cursor-pointer
          items-center
          justify-center
          rounded-2xl
          bg-[#0672A6]
          text-white
          shadow-lg
          transition
          hover:scale-105
          hover:brightness-110
          active:scale-95
          focus:outline-none
        "
      >
        <div className="flex size-[32px] items-center justify-center rounded-full border-[4px] border-white">
          <FaPlus className="size-4" aria-hidden="true" />
        </div>
      </button>

      {/* =====================================================
          MODAL DETAIL
      ===================================================== */}
      <RoomDetailModal
        room={modalState?.type === "detail" ? modalState.room : null}
        open={modalState?.type === "detail"}
        onClose={handleCloseDetail}
        onEdit={handleEditFromDetail}
        onDelete={handleDeleteRoom}
        onUnarchive={handleUnarchiveRoom}
        isSubmitting={isSubmitting}
      />

      {/* =====================================================
          MODAL EDIT
      ===================================================== */}
      <RoomEditModal
        room={modalState?.type === "edit" ? modalState.room : null}
        open={modalState?.type === "edit"}
        onClose={handleCloseEdit}
        onSave={handleSaveRoom}
      />

      {/* =====================================================
          MODAL TAMBAH
      ===================================================== */}
      <RoomAddModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleAddRoom}
        defaultGedung={building}
      />
    </div>
  );
}
