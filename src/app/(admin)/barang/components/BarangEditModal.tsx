"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  FaCamera,
  FaChevronDown,
  FaChevronUp,
  FaPlus,
  FaTimes,
  FaTrashAlt,
} from "react-icons/fa";
import { Barang } from "@/types/barang";

export type BarangUnitChanges = {
  addedCodes: string[];
  removedUnitIds: number[];
};

export type BarangEditModalProps = {
  barang: Barang | null;
  open: boolean;
  onClose: () => void;
  onSave: (
    barang: Barang,
    imageFile: File | null,
    unitChanges: BarangUnitChanges
  ) => void | Promise<void>;
  isSubmitting?: boolean;
};

const emptySubscribe = () => () => {};

function useIsClient() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

type BarangEditFormContentProps = {
  barang: Barang;
  onClose: () => void;
  onSave: (
    barang: Barang,
    imageFile: File | null,
    unitChanges: BarangUnitChanges
  ) => void | Promise<void>;
  isSubmitting?: boolean;
};

type UnitEntry = {
  id?: number;
  code: string;
  condition?: "good" | "damaged" | "maintenance";
};

function BarangEditFormContent({
  barang,
  onClose,
  onSave,
  isSubmitting = false,
}: BarangEditFormContentProps) {
  const modalBoxRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nama] = useState(barang.nama);

  // Kode Barang & Unit List
  const [isKodeDropdownOpen, setIsKodeDropdownOpen] = useState(false);
  const [unitEntries, setUnitEntries] = useState<UnitEntry[]>(() => {
    if (barang.units && barang.units.length > 0) {
      return barang.units
        .filter((u) => u.isActive !== false)
        .map((u) => ({
          id: u.id,
          code: u.inventoryCode,
          condition: u.condition,
        }));
    }
    if (barang.kodeList && barang.kodeList.length > 0) {
      return barang.kodeList.map((code) => ({ code, condition: "good" }));
    }
    return [{ code: barang.kodeBarang || "BRG_01", condition: "good" }];
  });
  const [removedUnitIds, setRemovedUnitIds] = useState<number[]>([]);
  const [activeKode, setActiveKode] = useState<string>(
    barang.kodeBarang || barang.kodeList?.[0] || "BRG_01"
  );

  // Foto Barang State
  const [gambarPreview, setGambarPreview] = useState<string>(
    barang.gambar || "/images/Barang E1.png"
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isHoveringImage, setIsHoveringImage] = useState(false);

  // Handle upload file baru langsung
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("File harus berupa gambar (jpg, png, webp, dll.)");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran file maksimal 5 MB.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setGambarPreview(objectUrl);
    setImageFile(file);
    e.target.value = "";
  };

  // Handler tombol ESC
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Handler Unit / Kode Barang
  const handleUpdateUnit = (index: number, val: string) => {
    setUnitEntries((prev) => {
      const next = [...prev];
      if (!next[index]?.id) {
        next[index] = { ...next[index], code: val };
      }
      return next;
    });
  };

  const handleRemoveUnit = (index: number) => {
    if (unitEntries.length <= 1) {
      alert("Minimal harus ada 1 kode barang.");
      return;
    }
    const target = unitEntries[index];
    if (target?.id) {
      setRemovedUnitIds((prev) =>
        prev.includes(target.id!) ? prev : [...prev, target.id!]
      );
    }
    const remaining = unitEntries.filter((_, i) => i !== index);
    setUnitEntries(remaining);
    if (activeKode === target?.code) {
      setActiveKode(remaining[0]?.code || "");
    }
  };

  const handleAddUnit = () => {
    const prefix = activeKode.split(/[_-]/)[0] || "BRG";
    const nextNum = String(unitEntries.length + 1).padStart(2, "0");
    const newCode = `${prefix}_${nextNum}`;
    setUnitEntries((prev) => [...prev, { code: newCode, condition: "good" }]);
  };

  const totalUnitCount = unitEntries.length;
  const tersediaCount = unitEntries.filter(
    (u) => !u.condition || u.condition === "good"
  ).length;
  const dibookingCount = Math.max(0, totalUnitCount - tersediaCount);

  const [jumlahUnitInput, setJumlahUnitInput] = useState(String(totalUnitCount));
  const [tersediaInput, setTersediaInput] = useState(String(tersediaCount));
  const [dibookingInput, setDibookingInput] = useState(String(dibookingCount));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanedEntries = unitEntries
      .map((u) => ({ ...u, code: u.code.trim() }))
      .filter((u) => u.code.length > 0);

    const cleanedCodes = cleanedEntries.map((u) => u.code);
    const addedCodes = cleanedEntries
      .filter((u) => !u.id)
      .map((u) => u.code);

    const updatedBarang: Barang = {
      ...barang,
      nama: nama.trim() || barang.nama,
      kodeBarang: cleanedCodes[0] || activeKode,
      kodeList: cleanedCodes,
      gambar: gambarPreview,
    };

    onSave(updatedBarang, imageFile, { addedCodes, removedUnitIds });
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[1px] animate-fadeIn"
    >
      <div
        ref={modalBoxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="barang-edit-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[720px] flex-col overflow-visible rounded-2xl bg-white p-6 shadow-2xl transition-all duration-200 focus:outline-none sm:p-7"
      >
          {/* Tombol Close (X) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup edit barang"
            className="absolute right-5 top-5 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none"
          >
            <FaTimes className="size-4 sm:size-5" aria-hidden="true" />
          </button>

          {/* Judul: Nama Barang (UPPERCASE sesuai desain Figma) */}
          <h2
            id="barang-edit-title"
            className="text-center text-2xl font-extrabold tracking-wide text-gray-900 uppercase"
          >
            {barang.nama}
          </h2>

          {/* Form Isi Dua Kolom */}
          <form onSubmit={handleSubmit} className="mt-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 items-start">
              {/* Kolom Kiri: Foto Barang */}
              <div className="flex flex-col">
                {/* Foto Barang – Bisa diklik untuk ganti */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="Klik untuk ganti foto"
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) =>
                    e.key === "Enter" && fileInputRef.current?.click()
                  }
                  onMouseEnter={() => setIsHoveringImage(true)}
                  onMouseLeave={() => setIsHoveringImage(false)}
                  className="relative w-full aspect-[4/3] max-h-[260px] cursor-pointer overflow-hidden rounded-xl border border-gray-200 bg-gray-50 shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006199]"
                >
                  <Image
                    src={gambarPreview}
                    alt={nama}
                    fill
                    sizes="(max-width: 768px) 100vw, 420px"
                    className="object-cover transition-transform duration-300"
                    priority
                    unoptimized={gambarPreview.startsWith("data:") || gambarPreview.startsWith("blob:")}
                  />

                  {/* Overlay hover dengan ikon kamera */}
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 transition-opacity duration-200"
                    style={{ opacity: isHoveringImage ? 1 : 0 }}
                  >
                    <FaCamera className="size-7 text-white drop-shadow" />
                    <span className="text-xs font-semibold text-white drop-shadow">
                      Klik untuk ganti foto
                    </span>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />

                <p className="mt-1.5 text-center text-[11px] text-gray-400">
                  Klik foto untuk ganti • Maks. 5 MB
                </p>
              </div>

              {/* Kolom Kanan: Informasi Barang, Kode Barang, & Tombol Simpan */}
              <div className="flex flex-col">
                {/* Heading Informasi Barang */}
                <h3 className="text-sm font-bold text-gray-900 sm:text-base">
                  Informasi Barang
                </h3>

                {/* Field Jumlah Unit, Tersedia, Dibooking */}
                <div className="mt-2.5 space-y-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Jumlah Unit
                    </label>
                    <input
                      type="text"
                      value={jumlahUnitInput}
                      onChange={(e) => setJumlahUnitInput(e.target.value)}
                      placeholder="Ketik disini"
                      className="h-[36px] w-full rounded-md border border-gray-300 bg-white px-3 text-[13px] text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#006199]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Tersedia
                    </label>
                    <input
                      type="text"
                      value={tersediaInput}
                      onChange={(e) => setTersediaInput(e.target.value)}
                      placeholder="Ketik disini"
                      className="h-[36px] w-full rounded-md border border-gray-300 bg-white px-3 text-[13px] text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#006199]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">
                      Dibooking
                    </label>
                    <input
                      type="text"
                      value={dibookingInput}
                      onChange={(e) => setDibookingInput(e.target.value)}
                      placeholder="Ketik disini"
                      className="h-[36px] w-full rounded-md border border-gray-300 bg-white px-3 text-[13px] text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#006199]"
                    />
                  </div>
                </div>

                {/* Heading Kode Barang */}
                <h3 className="mt-4 mb-2 text-sm font-bold text-gray-900 sm:text-base">
                  Kode Barang
                </h3>

                {/* Dropdown Kode Barang (Overlay agar modal tidak melebar / scroll) */}
                <div className="relative w-full h-[40px]">
                  {!isKodeDropdownOpen ? (
                    /* Tampilan Tertutup */
                    <button
                      type="button"
                      onClick={() => setIsKodeDropdownOpen(true)}
                      className="flex h-[40px] w-full items-center justify-between rounded-lg border border-gray-300 bg-white px-3.5 text-[13px] font-semibold text-gray-800 transition hover:border-gray-400 focus:outline-none"
                    >
                      <span>{activeKode}</span>
                      <FaChevronDown className="size-3.5 text-gray-600" />
                    </button>
                  ) : (
                    /* Tampilan Terbuka (Floating overlay sesuai desain) */
                    <div className="absolute left-0 right-0 top-0 z-30 w-full rounded-lg border border-gray-300 bg-white shadow-lg overflow-hidden animate-fadeIn">
                      {/* Header Dropdown */}
                      <button
                        type="button"
                        onClick={() => setIsKodeDropdownOpen(false)}
                        className="flex h-[36px] w-full items-center justify-between border-b border-gray-200 bg-gray-50/90 px-3.5 text-[12px] font-semibold text-gray-700 transition hover:bg-gray-100"
                      >
                        <span>Daftar Unit ({unitEntries.length})</span>
                        <FaChevronUp className="size-3 text-gray-600" />
                      </button>

                      {/* List Unit / Kode Inventaris */}
                      <div className="flex flex-col divide-y divide-gray-100 max-h-[150px] overflow-y-auto bg-white">
                        {unitEntries.map((entry, index) => {
                          const isExisting = Boolean(entry.id);
                          const isAvailable =
                            !entry.condition || entry.condition === "good";
                          return (
                            <div
                              key={entry.id ?? `new-${index}`}
                              className="flex items-center justify-between gap-2 px-3 py-2 bg-white"
                            >
                              <input
                                type="text"
                                value={entry.code}
                                readOnly={isExisting}
                                title={
                                  isExisting
                                    ? "Kode unit tersimpan tidak dapat diubah langsung"
                                    : "Masukkan kode unit baru"
                                }
                                onChange={(e) =>
                                  handleUpdateUnit(index, e.target.value)
                                }
                                placeholder="Kode Inventaris"
                                className={`min-w-0 flex-1 text-[13px] font-medium outline-none placeholder:text-gray-400 ${
                                  isExisting
                                    ? "text-gray-800 bg-transparent"
                                    : "text-gray-900 border-b border-gray-300 focus:border-[#006199]"
                                }`}
                              />
                              <span
                                className={`shrink-0 text-[11px] font-semibold ${
                                  isAvailable
                                    ? "text-[#16A34A]"
                                    : "text-[#DC2626]"
                                }`}
                              >
                                {isAvailable ? "Tersedia" : "Dibooking"}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveUnit(index)}
                                title="Hapus unit"
                                className="shrink-0 text-gray-500 hover:text-red-600 transition-colors p-1"
                              >
                                <FaTrashAlt className="size-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Tombol Tambah Unit */}
                      <button
                        type="button"
                        onClick={handleAddUnit}
                        className="flex w-full items-center justify-center gap-1.5 border-t border-gray-200 bg-white py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#006199] transition-colors"
                      >
                        <FaPlus className="size-3" />
                        <span>Tambah Unit</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Tombol Simpan Biru */}
                <div className="mt-6 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex h-[38px] min-w-[120px] px-5 items-center justify-center rounded-lg bg-[#006199] text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#004f7e] hover:shadow active:scale-95 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006199]"
                  >
                    {isSubmitting ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
  );
}

export default function BarangEditModal({
  barang,
  open,
  onClose,
  onSave,
  isSubmitting = false,
}: BarangEditModalProps) {
  const isClient = useIsClient();

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  if (!isClient || !open || !barang) return null;

  return createPortal(
    <BarangEditFormContent
      key={`${barang.id}-${barang.units?.length ?? 0}`}
      barang={barang}
      onClose={onClose}
      onSave={onSave}
      isSubmitting={isSubmitting}
    />,
    document.body
  );
}
