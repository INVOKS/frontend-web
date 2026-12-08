import Image from "next/image";
import { PeminjamanBarangItem, StatusPeminjaman } from "@/types/peminjaman";

type Props = {
  items: PeminjamanBarangItem[];
  statusCard?: StatusPeminjaman;
};

export default function DetailBarang({ items, statusCard }: Props) {
  const isSelesai = statusCard === "selesai";

  return (
    <div className="mt-3">
      <p className="text-xs font-semibold text-gray-700 mb-1.5">Detail Barang</p>
      <div className="flex flex-col gap-2">
        {items.map((item, idx) => {
          // Tentukan warna badge jumlah berdasarkan status card dan status barang
          let badgeColorClass = "bg-white text-gray-700 border-gray-300";
          if (isSelesai) {
            if (item.statusPengembalian === "dikembalikan") {
              badgeColorClass = "bg-[#00C853] text-white border-[#00C853]";
            } else {
              badgeColorClass = "bg-[#D32F2F] text-white border-[#D32F2F]";
            }
          }

          return (
            <div key={idx} className="flex items-center gap-3">
              {/* timeline dot & continuous vertical line */}
              <div className="relative flex w-3 items-center justify-center self-stretch shrink-0">
                {idx > 0 && (
                  <span className="absolute top-0 bottom-1/2 left-1/2 -translate-x-1/2 w-px bg-gray-400" />
                )}
                {idx < items.length - 1 && (
                  <span className="absolute top-1/2 -bottom-2 left-1/2 -translate-x-1/2 w-px bg-gray-400" />
                )}
                <span className="relative z-10 size-2 rounded-full bg-gray-800 shrink-0" />
              </div>

              {/* item card */}
              <div className="flex flex-1 items-center gap-2.5 border border-gray-200 rounded-md px-2.5 py-2 bg-white shadow-sm min-w-0">
                <div className="relative size-[46px] shrink-0 overflow-hidden rounded-sm bg-gray-100">
                  <Image
                    src={item.gambar}
                    alt={item.nama}
                    fill
                    className="object-cover"
                    sizes="46px"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-gray-800 leading-tight truncate">
                    {item.nama}
                  </p>
                  <p className="text-[10px] text-gray-500">{item.kode}</p>
                </div>
              </div>

              {/* jumlah badge di luar card */}
              <div
                className={`flex items-center justify-center size-[28px] border rounded-md text-[11px] font-semibold shrink-0 shadow-sm transition-colors ${badgeColorClass}`}
              >
                {item.jumlah}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

