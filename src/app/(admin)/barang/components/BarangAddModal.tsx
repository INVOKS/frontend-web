"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { FaPlus, FaTimes, FaTrashAlt } from "react-icons/fa";
import { Barang, ItemCategory, KategoriBarang } from "@/types/barang";

export type BarangAddModalProps = {
  open: boolean;
  onClose: () => void;
  onSave: (
    newBarang: Barang,
    imageFile: File | null,
    categoryId?: number
  ) => void | Promise<void>;
  defaultKategori: KategoriBarang;
  categories?: ItemCategory[];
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

export default function BarangAddModal({
  open,
  onClose,
  onSave,
  defaultKategori,
  categories = [],
  isSubmitting = false,
}: BarangAddModalProps) {
  const isClient = useIsClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [nama, setNama] = useState("");
  const [unitCodes, setUnitCodes] = useState<string[]>([""]);
  const [jumlahUnitInput, setJumlahUnitInput] = useState("1");
  const [kategori, setKategori] = useState<KategoriBarang>(defaultKategori);

  // Foto Barang State
  const [gambarPreview, setGambarPreview] = useState<string>("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    if (open) {
      setNama("");
      setUnitCodes([""]);
      setJumlahUnitInput("1");
      setKategori(defaultKategori);
      setGambarPreview("");
      setImageFile(null);
    }
  }, [open, defaultKategori]);

  // Handle ESC
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Lock scroll
  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  if (!isClient || !open) return null;

  // Upload file foto langsung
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

  const handleJumlahUnitChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, "");
    setJumlahUnitInput(digitsOnly);
    const parsed = parseInt(digitsOnly, 10);
    if (!isNaN(parsed) && parsed >= 1) {
      const targetCount = Math.min(parsed, 50);
      setUnitCodes((prev) => {
        if (prev.length === targetCount) return prev;
        if (prev.length < targetCount) {
          return [...prev, ...Array(targetCount - prev.length).fill("")];
        }
        return prev.slice(0, targetCount);
      });
    }
  };

  const handleUnitCodeChange = (index: number, val: string) => {
    setUnitCodes((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleAddUnitCode = () => {
    setUnitCodes((prev) => {
      const next = [...prev, ""];
      setJumlahUnitInput(String(next.length));
      return next;
    });
  };

  const handleRemoveUnitCode = (index: number) => {
    if (unitCodes.length <= 1) {
      alert("Minimal harus ada 1 kode barang.");
      return;
    }
    setUnitCodes((prev) => {
      const next = prev.filter((_, i) => i !== index);
      setJumlahUnitInput(String(next.length));
      return next;
    });
  };

  const cleanedUnitCodes = unitCodes
    .map((c) => c.trim().toUpperCase())
    .filter((c) => c.length > 0);

  const isFormValid =
    nama.trim().length > 0 && cleanedUnitCodes.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!isFormValid) {
      alert("Mohon lengkapi Nama Barang dan minimal 1 Kode Barang.");
      return;
    }
    if (!imageFile) {
      alert("Foto utama barang wajib diunggah.");
      return;
    }

    const matchedCategory = categories.find(
      (c) =>
        (c.slug || "").toUpperCase() === kategori.toUpperCase() ||
        (c.code || "").toUpperCase() === kategori.toUpperCase() ||
        c.name.toUpperCase() === kategori.toUpperCase()
    );

    const fallbackImg =
      kategori.toUpperCase() === "ELEKTRONIK"
        ? "/images/Barang E1.png"
        : "/images/Barang F1.png";

    const newBarang: Barang = {
      id: `barang-${Date.now()}`,
      nama: nama.trim(),
      kategori,
      categoryId: matchedCategory?.id,
      kodeBarang: cleanedUnitCodes[0],
      kodeList: cleanedUnitCodes,
      gambar: gambarPreview || fallbackImg,
      detail: "",
      spesifikasi: [],
    };

    onSave(newBarang, imageFile, matchedCategory?.id);
  };

  const modalContent = (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px] animate-fadeIn"
    >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tambah-barang-title"
          onClick={(e) => e.stopPropagation()}
          className="relative flex w-full max-w-[760px] flex-col rounded-2xl bg-white p-7 sm:p-9 shadow-2xl"
        >
          {/* Tombol Close */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-5 top-5 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <FaTimes className="size-4" />
          </button>

          {/* Judul: Tambah Barang (Sesuai Image 2) */}
          <h2
            id="tambah-barang-title"
            className="text-center text-2xl font-bold tracking-tight text-gray-900"
          >
            Tambah Barang
          </h2>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 items-start">
              {/* Kolom Kiri: Foto Barang & Kategori */}
              <div className="flex flex-col">
                <label className="mb-2 text-sm font-bold text-gray-900">
                  Foto Barang
                </label>

                {!gambarPreview ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
                    className="flex w-full aspect-[4/3] max-h-[220px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl bg-[#006199] text-white shadow-sm transition hover:bg-[#004f7e] active:scale-[0.99]"
                    title="Pilih Foto Barang"
                  >
                    <svg
                      className="size-12 text-white"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 12H4V8h16v10z" />
                      <path d="M12 9.5l-3.5 3.5h2.5v3.5h2v-3.5h2.5z" />
                    </svg>
                    <span className="text-xs font-semibold">Unggah Foto Barang</span>
                  </div>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
                    className="group relative w-full aspect-[4/3] max-h-[220px] cursor-pointer overflow-hidden rounded-xl border border-gray-300 shadow-sm"
                    title="Klik untuk ganti foto"
                  >
                    <Image
                      src={gambarPreview}
                      alt="Preview"
                      fill
                      className="object-cover"
                      unoptimized={gambarPreview.startsWith("data:") || gambarPreview.startsWith("blob:")}
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-xs font-semibold text-white">Klik untuk ganti foto</span>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />

                {/* Kategori Barang */}
                <div className="mt-4 flex flex-col">
                  <label className="mb-1.5 text-sm font-bold text-gray-900">
                    Kategori Barang
                  </label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value as KategoriBarang)}
                    className="h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-800 outline-none focus:border-[#006199]"
                  >
                    {categories.length > 0 ? (
                      categories.map((cat) => {
                        const val = (cat.slug || cat.code || cat.name).toUpperCase();
                        return (
                          <option key={cat.id} value={val}>
                            {cat.name}
                          </option>
                        );
                      })
                    ) : (
                      <option value="" disabled>
                        Kategori belum tersedia di database
                      </option>
                    )}
                  </select>
                </div>
              </div>

              {/* Kolom Kanan: Nama Barang, Informasi Barang, & Kode Barang */}
              <div className="flex flex-col">
                {/* Nama Barang */}
                <div className="flex flex-col">
                  <label className="mb-1.5 text-sm font-bold text-gray-900">
                    Nama Barang
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Ketik disini"
                    className="h-[38px] w-full rounded-md border border-gray-300 px-3.5 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#006199]"
                  />
                </div>

                {/* Informasi Barang */}
                <h3 className="mt-4 text-sm font-bold text-gray-900">
                  Informasi Barang
                </h3>
                <div className="mt-2">
                  <label className="mb-1 block text-xs font-medium text-gray-600">
                    Jumlah Unit
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={jumlahUnitInput}
                    onChange={(e) => handleJumlahUnitChange(e.target.value)}
                    placeholder="Ketik jumlah unit (mis. 3)"
                    className="h-[36px] w-full rounded-md border border-gray-300 bg-white px-3 text-[13px] font-medium text-gray-800 outline-none placeholder:text-gray-400 focus:border-[#006199]"
                  />
                </div>

                {/* Kode Barang (Daftar Unit + Tambah Unit) */}
                <h3 className="mt-4 mb-2 text-sm font-bold text-gray-900">
                  Kode Barang
                </h3>
                <div className="w-full rounded-lg border border-gray-300 bg-white overflow-hidden">
                  <div className="flex flex-col divide-y divide-gray-100 max-h-[150px] overflow-y-auto">
                    {unitCodes.map((code, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <input
                          type="text"
                          required={index === 0}
                          value={code}
                          onChange={(e) =>
                            handleUnitCodeChange(index, e.target.value)
                          }
                          placeholder={`Contoh: PY_${index + 1}`}
                          className="min-w-0 flex-1 text-[13px] font-medium text-gray-900 outline-none placeholder:text-gray-400"
                        />
                        {unitCodes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveUnitCode(index)}
                            title="Hapus unit"
                            className="shrink-0 text-gray-400 hover:text-red-600 transition-colors p-1"
                          >
                            <FaTrashAlt className="size-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddUnitCode}
                    className="flex w-full items-center justify-center gap-1.5 border-t border-gray-200 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 hover:text-[#006199] transition-colors"
                  >
                    <FaPlus className="size-3" />
                    <span>Tambah Unit</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Tombol Aksi: Batal (Merah) & Simpan (Biru) */}
            <div className="mt-7 flex justify-end gap-3.5">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="flex h-[38px] w-[95px] items-center justify-center rounded-lg bg-[#B00000] text-sm font-semibold text-white shadow-sm transition hover:bg-[#900000] active:scale-95 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex h-[38px] min-w-[110px] px-5 items-center justify-center rounded-lg bg-[#006199] text-sm font-semibold text-white shadow-sm transition hover:bg-[#004f7e] active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      </div>
  );

  return createPortal(modalContent, document.body);
}
