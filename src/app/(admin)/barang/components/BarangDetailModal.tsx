"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Archive, ArchiveRestore } from "lucide-react";
import { FaChevronDown, FaPencilAlt, FaTimes } from "react-icons/fa";
import { Barang } from "@/types/barang";

export type BarangDetailModalProps = {
  barang: Barang | null;
  open: boolean;
  onClose: () => void;
  onEdit?: (barang: Barang) => void;
  onDelete?: (barang: Barang) => void;
  onUnarchive?: (barang: Barang) => void;
  isLoadingDetail?: boolean;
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

export default function BarangDetailModal({
  barang,
  open,
  onClose,
  onEdit,
  onDelete,
  onUnarchive,
  isLoadingDetail = false,
  isSubmitting = false,
}: BarangDetailModalProps) {
  const isClient = useIsClient();
  const modalBoxRef = useRef<HTMLDivElement>(null);
  const [selectedKode, setSelectedKode] = useState<string>("");

  // Kunci scroll body saat modal terbuka
  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  // Tangani tombol ESC
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!isClient || !open || !barang) return null;

  const isArchived = barang.isActive === false;

  const handleEditClick = () => {
    if (onEdit) onEdit(barang);
  };

  const handleArchiveClick = () => {
    if (isSubmitting) return;
    const isConfirmed = window.confirm(
      `Arsipkan barang "${barang.nama}"? Barang akan disembunyikan dari pengguna dan dapat diaktifkan kembali.`
    );
    if (isConfirmed && onDelete) {
      onDelete(barang);
    }
  };

  const handleUnarchiveClick = () => {
    if (isSubmitting) return;
    const isConfirmed = window.confirm(
      `Aktifkan kembali barang "${barang.nama}"? Barang akan tampil kembali untuk pengguna.`
    );
    if (isConfirmed && onUnarchive) {
      onUnarchive(barang);
    }
  };

  const kodeOptions =
    barang.kodeList && barang.kodeList.length > 0
      ? barang.kodeList
      : [barang.kodeBarang || (isLoadingDetail ? "Memuat kode..." : "-")];

  const currentSelectedKode = kodeOptions.includes(selectedKode)
    ? selectedKode
    : kodeOptions[0] || "";

  const totalUnit =
    barang.totalStok ??
    (barang.units && barang.units.length > 0
      ? barang.units.filter((u) => u.isActive !== false).length
      : kodeOptions.filter((c) => c && c !== "-").length);
  const tersediaNowUnit = barang.availableNowUnits;
  const sedangDipinjamUnit = barang.borrowedNowUnits;

  const modalContent = (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[1px] animate-fadeIn"
    >
      <div
        ref={modalBoxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="barang-detail-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[780px] max-h-[90vh] flex-col overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl transition-all duration-200 focus:outline-none sm:p-8 md:p-9"
      >
        {/* Tombol Close (X) */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail barang"
          className="absolute right-5 top-5 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none"
        >
          <FaTimes className="size-4 sm:size-5" aria-hidden="true" />
        </button>

        {/* Judul: Nama Barang (UPPERCASE) */}
        <h2
          id="barang-detail-title"
          className="text-center text-2xl font-extrabold tracking-wide text-gray-900 uppercase"
        >
          {barang.nama}
        </h2>

        {/* Layout Dua Kolom */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 items-start">
          {/* Kolom Kiri: Foto Barang */}
          <div className="flex flex-col">
            <div className="relative w-full aspect-[4/3] max-h-[260px] overflow-hidden rounded-xl border border-gray-100 bg-gray-50 shadow-xs">
              <Image
                src={barang.gambar || "/images/Barang E1.png"}
                alt={barang.nama}
                fill
                sizes="(max-width: 768px) 100vw, 420px"
                className="object-cover"
                priority
                unoptimized={barang.gambar.startsWith("blob:")}
              />
            </div>
          </div>

          {/* Kolom Kanan: Informasi Barang, Kode Barang, & Tombol Aksi */}
          <div className="flex flex-col justify-between h-full">
            <div>
              {/* Heading Informasi Barang */}
              <h3 className="text-sm font-bold text-gray-900 sm:text-base">
                Informasi Barang
              </h3>

              {/* Ringkasan Unit */}
              <div className="mt-2.5 space-y-2 text-[13px] sm:text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Jumlah Unit</span>
                  <span className="font-semibold text-gray-900">
                    {totalUnit} unit
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Tersedia</span>
                  <span className="font-semibold text-gray-900">
                    {tersediaNowUnit != null ? `${tersediaNowUnit} unit` : "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Sedang dipinjam</span>
                  <span className="font-semibold text-gray-900">
                    {sedangDipinjamUnit != null ? `${sedangDipinjamUnit} unit` : "-"}
                  </span>
                </div>
                <p className="pt-1 text-[11px] leading-snug text-gray-400">
                  Dihitung berdasarkan waktu saat ini. Jadwal per tanggal ada di Kelola Peminjaman.
                </p>
              </div>

              {/* Heading Kode Barang */}
              <h3 className="mt-5 mb-2 text-sm font-bold text-gray-900 sm:text-base">
                Kode Barang
              </h3>

              {/* Dropdown Kode Barang */}
              <div className="relative">
                <select
                  value={currentSelectedKode}
                  onChange={(e) => setSelectedKode(e.target.value)}
                  aria-label="Pilih kode barang"
                  className="h-[42px] w-full rounded-lg border border-gray-300 bg-white px-3.5 pr-10 text-[13px] font-semibold text-gray-800 outline-none appearance-none transition-colors focus:border-[#0F5A96] focus:ring-1 focus:ring-[#0F5A96] cursor-pointer"
                >
                  {kodeOptions.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-600">
                  <FaChevronDown className="size-3.5" aria-hidden="true" />
                </div>
              </div>
            </div>

            {/* Tombol Aksi: Edit & Arsipkan / Aktifkan kembali */}
            <div className="mt-8 flex items-center justify-end gap-3.5">
              {isArchived && (
                <span className="mr-auto rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  Diarsipkan
                </span>
              )}

              {/* Tombol Edit */}
              <button
                type="button"
                onClick={handleEditClick}
                disabled={isSubmitting}
                title="Edit barang"
                aria-label="Edit barang"
                className="flex size-[44px] items-center justify-center rounded-lg bg-[#14A91F] text-white shadow-sm transition-all duration-150 hover:bg-[#118f1a] hover:shadow active:scale-95 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14A91F] cursor-pointer"
              >
                <FaPencilAlt className="size-4" aria-hidden="true" />
              </button>

              {isArchived ? (
                <button
                  type="button"
                  onClick={handleUnarchiveClick}
                  disabled={isSubmitting}
                  title="Aktifkan kembali barang"
                  aria-label="Aktifkan kembali barang"
                  className="inline-flex h-[44px] items-center gap-2 rounded-lg bg-[#0672A6] px-4 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:brightness-110 hover:shadow active:scale-95 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0672A6] cursor-pointer"
                >
                  <ArchiveRestore className="size-4" aria-hidden="true" />
                  <span>{isSubmitting ? "Memproses..." : "Aktifkan kembali"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleArchiveClick}
                  disabled={isSubmitting}
                  title="Arsipkan barang"
                  aria-label="Arsipkan barang"
                  className="inline-flex h-[44px] items-center gap-2 rounded-lg bg-[#B00000] px-4 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#940000] hover:shadow active:scale-95 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B00000] cursor-pointer"
                >
                  <Archive className="size-4" aria-hidden="true" />
                  <span>{isSubmitting ? "Memproses..." : "Arsipkan"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

