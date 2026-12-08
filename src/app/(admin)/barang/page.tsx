"use client";

import { useState, useEffect, useCallback } from "react";
import { FaPlus } from "react-icons/fa";
import { Barang, ItemCategory, KategoriBarang } from "@/types/barang";
import barangService, { ItemResponseData } from "@/service/barang.service";
import HeaderTabs from "./components/HeaderTabs";
import BarangCard from "./components/BarangCard";
import BarangDetailModal from "./components/BarangDetailModal";
import BarangEditModal, { BarangUnitChanges } from "./components/BarangEditModal";
import BarangAddModal from "./components/BarangAddModal";

// ─── Helper: Konversi specifications JSON object (backend) -> string[] (UI) ───
function parseSpecificationsFromBackend(
  specs: Record<string, unknown> | null | undefined
): string[] {
  if (!specs || typeof specs !== "object" || Array.isArray(specs)) {
    return [];
  }
  return Object.entries(specs).map(([key, value]) => {
    if (/^(spec|item)_?\d+$/i.test(key)) {
      return String(value ?? "");
    }
    return `${key}: ${String(value ?? "")}`;
  });
}

// ─── Helper: Konversi string[] (UI) -> specifications JSON object (backend) ───
function buildSpecificationsPayload(
  lines: string[]
): Record<string, string> | null {
  const cleaned = lines.map((l) => l.trim()).filter(Boolean);
  if (cleaned.length === 0) return null;

  const result: Record<string, string> = {};
  cleaned.forEach((line, index) => {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const baseKey = line.slice(0, colonIdx).trim();
      const val = line.slice(colonIdx + 1).trim();
      if (baseKey && val) {
        let finalKey = baseKey;
        let suffix = 2;
        while (finalKey in result) {
          finalKey = `${baseKey} (${suffix++})`;
        }
        result[finalKey] = val;
        return;
      }
    }
    result[`spec_${index + 1}`] = line;
  });

  return result;
}

// ─── Helper: Konversi ItemResponseData (backend) -> Barang (UI) ────────────────
function mapItemFromBackend(item: ItemResponseData): Barang {
  const categoryKey = (
    item.category?.slug ||
    item.category?.code ||
    item.category?.name ||
    "ELEKTRONIK"
  ).toUpperCase();

  const activeUnits = (item.units || []).filter((u) => u.isActive !== false);
  const kodeList = activeUnits.map((u) => u.inventoryCode);

  return {
    id: item.id,
    nama: item.name,
    kategori: categoryKey,
    categoryId: item.categoryId,
    gambar: item.imageUrl || "/images/Barang E1.png",
    imageUrl: item.imageUrl,
    kodeBarang: kodeList[0] || "",
    kodeList,
    units: activeUnits,
    detail: item.description || "",
    spesifikasi: parseSpecificationsFromBackend(item.specifications),
    stokTersedia: item.availableUnits,
    totalStok: item.totalUnits,
    borrowedNowUnits: item.borrowedNowUnits,
    availableNowUnits: item.availableNowUnits,
    isActive: item.isActive,
  };
}

export default function BarangPage() {
  const [barangList, setBarangList] = useState<Barang[]>([]);
  const [categories, setCategories] = useState<ItemCategory[]>([]);
  const [activeCategory, setActiveCategory] =
    useState<KategoriBarang>("ELEKTRONIK");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showArchived, setShowArchived] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Modal State (Detail atau Edit)
  const [modalState, setModalState] = useState<{
    type: "detail" | "edit";
    barang: Barang;
  } | null>(null);

  // Ambil daftar kategori dan barang dari backend
  const fetchBarangData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [categoriesRes, itemsRes] = await Promise.all([
        barangService.getCategories(),
        barangService.getItems(
          showArchived ? { includeInactive: true } : undefined
        ),
      ]);

      const categoriesData = categoriesRes.data || [];
      const itemsData = itemsRes.data || [];

      setCategories(categoriesData);
      const mappedItems = itemsData.map(mapItemFromBackend);
      setBarangList(mappedItems);

      if (categoriesData.length > 0) {
        setActiveCategory((prev) => {
          const exists = categoriesData.some(
            (c) =>
              (c.slug || c.code || c.name).toUpperCase() === prev.toUpperCase()
          );
          if (exists) return prev;
          return (
            categoriesData[0].slug ||
            categoriesData[0].code ||
            categoriesData[0].name
          ).toUpperCase();
        });
      }

      return mappedItems;
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal memuat data barang dari server.";
      setErrorMessage(msg);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [showArchived]);

  useEffect(() => {
    Promise.resolve().then(() => {
      void fetchBarangData();
    });
  }, [fetchBarangData]);

  // Filter barang sesuai kategori dan status arsip yang aktif
  const filteredBarang = barangList.filter(
    (item) =>
      item.kategori.toUpperCase() === activeCategory.toUpperCase() &&
      (showArchived ? item.isActive === false : item.isActive !== false)
  );

  // Handler klik kartu barang -> buka detail & fetch detail unit terbaru
  const handleCardClick = async (barang: Barang) => {
    setModalState({
      type: "detail",
      barang,
    });
    setIsLoadingDetail(true);
    try {
      const detailRes = await barangService.getItemById(barang.id);
      if (detailRes.data) {
        const detailedBarang = mapItemFromBackend(detailRes.data);
        setModalState((prev) =>
          prev && String(prev.barang.id) === String(barang.id)
            ? { ...prev, barang: detailedBarang }
            : prev
        );
      }
    } catch (err) {
      console.error("Gagal mengambil detail unit barang:", err);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  // Dari modal detail ke edit
  const handleEditFromDetail = (barang: Barang) => {
    setModalState({
      type: "edit",
      barang,
    });
  };

  // Tutup edit kembali ke detail
  const handleCloseEdit = () => {
    if (modalState?.barang) {
      setModalState({
        type: "detail",
        barang: modalState.barang,
      });
    } else {
      setModalState(null);
    }
  };

  const handleCloseDetail = () => {
    setModalState(null);
  };

  // Tambah Barang Baru ke backend
  const handleAddBarang = async (
    newBarang: Barang,
    imageFile: File | null,
    categoryId?: number
  ) => {
    const resolvedCategoryId =
      categoryId ??
      categories.find(
        (c) =>
          (c.slug || "").toUpperCase() === newBarang.kategori.toUpperCase() ||
          (c.code || "").toUpperCase() === newBarang.kategori.toUpperCase() ||
          c.name.toUpperCase() === newBarang.kategori.toUpperCase()
      )?.id;

    if (!resolvedCategoryId) {
      alert(
        "Kategori barang belum tersedia di database. Jalankan seed backend (npm run db:seed) terlebih dahulu."
      );
      return;
    }
    if (!imageFile) {
      alert("Foto utama barang wajib diunggah.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("categoryId", String(resolvedCategoryId));
      formData.append("name", newBarang.nama.trim());
      if (newBarang.detail.trim()) {
        formData.append("description", newBarang.detail.trim());
      }

      const specsObj = buildSpecificationsPayload(newBarang.spesifikasi);
      if (specsObj) {
        formData.append("specifications", JSON.stringify(specsObj));
      }

      const codes =
        newBarang.kodeList && newBarang.kodeList.length > 0
          ? newBarang.kodeList
          : [newBarang.kodeBarang];
      const unitsPayload = codes.map((code) => ({
        inventoryCode: code.trim().toUpperCase(),
        condition: "good",
      }));
      formData.append("units", JSON.stringify(unitsPayload));
      formData.append("image", imageFile);

      await barangService.createItem(formData);
      await fetchBarangData();
      setIsAddModalOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal menambahkan barang.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Simpan Perubahan Edit Barang ke backend
  const handleSaveBarang = async (
    updatedBarang: Barang,
    imageFile: File | null,
    unitChanges: BarangUnitChanges
  ) => {
    setIsSubmitting(true);
    try {
      const specsObj = buildSpecificationsPayload(updatedBarang.spesifikasi);

      if (imageFile) {
        const formData = new FormData();
        formData.append("name", updatedBarang.nama.trim());
        formData.append("description", updatedBarang.detail.trim());
        formData.append("specifications", JSON.stringify(specsObj));
        formData.append("image", imageFile);
        await barangService.updateItemWithImage(updatedBarang.id, formData);
      } else {
        await barangService.updateItemData(updatedBarang.id, {
          name: updatedBarang.nama.trim(),
          description: updatedBarang.detail.trim() || null,
          specifications: specsObj,
        });
      }

      // Tambahkan unit baru jika ada
      if (unitChanges.addedCodes.length > 0) {
        await barangService.addUnitsToItem(
          updatedBarang.id,
          unitChanges.addedCodes.map((code) => ({
            inventoryCode: code.trim().toUpperCase(),
            condition: "good",
          }))
        );
      }

      // Nonaktifkan unit yang dihapus jika ada
      if (unitChanges.removedUnitIds.length > 0) {
        await Promise.all(
          unitChanges.removedUnitIds.map((unitId) =>
            barangService.updateUnit(unitId, { isActive: false })
          )
        );
      }

      const [detailRes] = await Promise.all([
        barangService.getItemById(updatedBarang.id),
        fetchBarangData(),
      ]);

      const freshBarang = detailRes.data
        ? mapItemFromBackend(detailRes.data)
        : updatedBarang;

      setModalState({
        type: "detail",
        barang: freshBarang,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal memperbarui data barang.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Arsipkan Barang di backend
  const handleDeleteBarang = async (barang: Barang) => {
    setIsSubmitting(true);
    try {
      await barangService.archiveItem(barang.id);
      await fetchBarangData();
      setModalState(null);
      setToastMessage(`Barang "${barang.nama}" berhasil diarsipkan.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengarsipkan barang.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Aktifkan kembali Barang dari arsip
  const handleUnarchiveBarang = async (barang: Barang) => {
    setIsSubmitting(true);
    try {
      await barangService.unarchiveItem(barang.id);
      await fetchBarangData();
      setModalState(null);
      setToastMessage(`Barang "${barang.nama}" berhasil diaktifkan kembali.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengaktifkan kembali barang.";
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-white pb-24">
      {/* =====================================================
          HEADER KATEGORI BARANG (FURNITUR & ELEKTRONIK)
      ===================================================== */}
      <HeaderTabs
        activeTab={activeCategory}
        onTabChange={(tab) => setActiveCategory(tab)}
        categories={categories}
        showArchived={showArchived}
        onToggleArchived={() => setShowArchived((prev) => !prev)}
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
          GRID KARTU BARANG (5 Kolom per Baris Sesuai Desain)
      ===================================================== */}
      <main className="w-full">
        {isLoading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="size-8 animate-spin rounded-full border-4 border-[#0672A6] border-t-transparent" />
              <p className="text-sm font-medium text-gray-500">
                Memuat data barang...
              </p>
            </div>
          </div>
        ) : errorMessage ? (
          <div className="mx-auto mt-10 max-w-md rounded-xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-sm font-medium text-red-700">{errorMessage}</p>
            <button
              type="button"
              onClick={fetchBarangData}
              className="mt-4 rounded-lg bg-[#0672A6] px-5 py-2 text-xs font-semibold text-white transition hover:brightness-110"
            >
              Coba Lagi
            </button>
          </div>
        ) : (
          <div
            key={activeCategory}
            className="grid grid-cols-2 gap-6 sm:gap-7 xl:gap-8 px-6 sm:px-8 xl:px-[56px] py-[30px] md:grid-cols-3 xl:grid-cols-5 animate-fadeIn"
          >
            {filteredBarang.length > 0 ? (
              filteredBarang.map((item) => (
                <BarangCard
                  key={item.id}
                  barang={item}
                  onClick={() => handleCardClick(item)}
                />
              ))
            ) : (
              <div className="col-span-full py-16 text-center text-gray-500">
                {showArchived ? (
                  <>Belum ada barang yang diarsipkan di kategori {activeCategory}.</>
                ) : (
                  <>
                    Belum ada barang di kategori {activeCategory}. Klik tombol{" "}
                    <strong>+</strong> di pojok kanan bawah untuk menambahkan.
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* =====================================================
          TOMBOL FLOATING TAMBAH BARANG (+)
      ===================================================== */}
      <button
        type="button"
        onClick={() => setIsAddModalOpen(true)}
        aria-label="Tambah barang"
        className="fixed bottom-8 right-8 z-30 flex size-[56px] cursor-pointer items-center justify-center rounded-2xl bg-[#0672A6] text-white shadow-lg transition hover:scale-105 hover:brightness-110 active:scale-95 focus:outline-none"
      >
        <div className="flex size-[32px] items-center justify-center rounded-full border-[4px] border-white">
          <FaPlus className="size-4" aria-hidden="true" />
        </div>
      </button>

      {/* =====================================================
          MODAL DETAIL BARANG
      ===================================================== */}
      <BarangDetailModal
        barang={modalState?.type === "detail" ? modalState.barang : null}
        open={modalState?.type === "detail"}
        onClose={handleCloseDetail}
        onEdit={handleEditFromDetail}
        onDelete={handleDeleteBarang}
        onUnarchive={handleUnarchiveBarang}
        isLoadingDetail={isLoadingDetail}
        isSubmitting={isSubmitting}
      />

      {/* =====================================================
          MODAL EDIT BARANG
      ===================================================== */}
      <BarangEditModal
        barang={modalState?.type === "edit" ? modalState.barang : null}
        open={modalState?.type === "edit"}
        onClose={handleCloseEdit}
        onSave={handleSaveBarang}
        isSubmitting={isSubmitting}
      />

      {/* =====================================================
          MODAL TAMBAH BARANG
      ===================================================== */}
      <BarangAddModal
        open={isAddModalOpen}
        defaultKategori={activeCategory}
        categories={categories}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleAddBarang}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
