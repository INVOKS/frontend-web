"use client";

import Image from "next/image";

type RoomCardProps = {
  name: string;          // "Ruang 101"
  capacityMin: number;   // 80
  capacityMax: number;   // 100
  imageUrl?: string;     // default "/images/ruang1.jpg"
  isArchived?: boolean;
  onClick?: () => void;
};

export default function RoomCard({
  name,
  capacityMin,
  capacityMax,
  imageUrl = "/images/ruang1.jpg",
  isArchived = false,
  onClick,
}: RoomCardProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick?.();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      aria-label={`Lihat detail ${name}`}
      className={`group relative flex h-[196px] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-md bg-white px-4 py-5 shadow-[0_2px_8px_rgba(0,0,0,0.10)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_4px_14px_rgba(0,0,0,0.15)] focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar ${
        isArchived ? "opacity-70" : ""
      }`}
    >
      {isArchived && (
        <span className="absolute right-2 top-2 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
          Diarsipkan
        </span>
      )}
      <div className="relative h-[74px] w-[92px] shrink-0 overflow-hidden rounded-[3px] bg-gray-100 shadow-xs">
        <Image
          src={imageUrl}
          alt={name}
          width={92}
          height={74}
          className="size-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      </div>
      <div className="text-center">
        <h3 className="text-[14px] font-bold text-black transition-colors group-hover:text-sidebar">
          {name}
        </h3>
        <p className="mt-1 text-[11px] leading-tight text-neutral-700">
          Kapasitas {capacityMin} - {capacityMax} orang
        </p>
      </div>
    </div>
  );
}