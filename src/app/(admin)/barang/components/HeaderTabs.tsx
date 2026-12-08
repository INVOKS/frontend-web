"use client";

import { Archive } from "lucide-react";
import { ItemCategory, KategoriBarang } from "@/types/barang";

type HeaderTabsProps = {
  activeTab: KategoriBarang;
  onTabChange: (tab: KategoriBarang) => void;
  categories?: ItemCategory[];
  showArchived?: boolean;
  onToggleArchived?: () => void;
};

const DEFAULT_TABS: KategoriBarang[] = ["ELEKTRONIK", "FURNITUR"];

export default function HeaderTabs({
  activeTab,
  onTabChange,
  categories,
  showArchived = false,
  onToggleArchived,
}: HeaderTabsProps) {
  const tabs: KategoriBarang[] =
    categories && categories.length > 0
      ? categories.map((c) => (c.slug || c.code || c.name).toUpperCase())
      : DEFAULT_TABS;

  return (
    <header className="h-[64px] bg-white border-b border-gray-200 flex items-center justify-between px-6 select-none shadow-sm">
      {/* ── Tab Kategori Barang (Kiri) ── */}
      <nav aria-label="Tab Kategori Barang" className="flex items-center gap-1 h-full">
        {tabs.map((tab) => {
          const isActive = activeTab.toUpperCase() === tab.toUpperCase();
          return (
            <button
              key={tab}
              type="button"
              onClick={() => onTabChange(tab)}
              className={`
                h-[36px] px-5 rounded-full text-sm font-bold uppercase transition-all duration-150 cursor-pointer focus:outline-none
                ${
                  isActive
                    ? "bg-[#FFC400] text-black shadow-sm"
                    : "text-gray-700 hover:bg-gray-100"
                }
              `}
            >
              {tab}
            </button>
          );
        })}
      </nav>

      {/* ── Kanan: Toggle Arsip & Hallo Admin INVOKS ── */}
      <div className="flex items-center gap-4">
        {onToggleArchived && (
          <button
            type="button"
            onClick={onToggleArchived}
            aria-pressed={showArchived}
            className={`inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer focus:outline-none ${
              showArchived
                ? "bg-amber-100 border-amber-400 text-amber-900"
                : "bg-white border-gray-300 text-gray-700 hover:bg-gray-100"
            }`}
          >
            <Archive className="size-3.5" aria-hidden="true" />
            <span>Arsip</span>
          </button>
        )}
        <span className="text-sm text-[#213F6B] whitespace-nowrap">
          Hallo, <strong className="font-bold">Admin INVOKS</strong>
        </span>
      </div>
    </header>
  );
}
