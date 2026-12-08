"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FaBars,
  FaBuilding,
  FaHome,
  FaInbox,
  FaShoppingBag,
  FaTimes,
  FaUserCircle,
} from "react-icons/fa";
import { MdLogout } from "react-icons/md";
import { logout } from "@/service/auth.service";

const navigationItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: FaHome,
  },
  {
    label: "Ruangan",
    href: "/ruangan",
    icon: FaBuilding,
  },
  {
    label: "Barang",
    href: "/barang",
    icon: FaInbox,
  },
  {
    label: "Kelola Peminjaman",
    href: "/kelola-peminjaman",
    icon: FaShoppingBag,
  },
  {
    label: "Profil",
    href: "/profil",
    icon: FaUserCircle,
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Tutup drawer otomatis saat menekan tombol Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleLogout = () => {
    if (confirm("Apakah Anda yakin ingin keluar dari akun admin?")) {
      setIsOpen(false);
      logout();
    }
  };

  return (
    <>
      {/* Mobile & Tablet Top Bar (< lg) */}
      <div className="sticky top-0 z-30 flex h-14 w-full items-center justify-between bg-[#025D96] px-4 text-white shadow-sm lg:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={isOpen}
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/10 focus:outline-none"
          >
            <FaBars className="text-xl" aria-hidden="true" />
          </button>

          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <div className="relative flex size-8 shrink-0 items-center justify-center">
              <Image
                src="/images/logoinvoks.png"
                alt="Logo INVOKS"
                width={32}
                height={32}
                className="object-contain"
                priority
              />
            </div>
            <span className="text-lg font-extrabold uppercase tracking-wider">
              INVOKS
            </span>
          </Link>
        </div>
      </div>

      {/* Backdrop Overlay untuk Mobile & Tablet */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Sidebar Drawer (Mobile/Tablet) & Sticky Sidebar (Desktop lg+) */}
      <aside
        className={`
          fixed
          inset-y-0
          left-0
          z-50
          flex
          h-screen
          w-[245px]
          shrink-0
          select-none
          flex-col
          justify-between
          bg-[#025D96]
          py-6
          text-white
          transition-transform
          duration-200
          ease-in-out
          lg:sticky
          lg:top-0
          lg:z-auto
          lg:translate-x-0
          ${isOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"}
        `}
      >
        {/* Top Section */}
        <div>
          {/* Logo & Brand + Tombol Close di Mobile/Tablet */}
          <div className="mb-8 flex items-center justify-between px-6">
            <Link
              href="/dashboard"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 focus:outline-none"
            >
              <div className="relative flex size-10 shrink-0 items-center justify-center">
                <Image
                  src="/images/logoinvoks.png"
                  alt="Logo INVOKS"
                  width={40}
                  height={40}
                  className="object-contain"
                  priority
                />
              </div>

              <span className="text-2xl font-extrabold uppercase tracking-wider">
                INVOKS
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Tutup menu navigasi"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/10 hover:text-white focus:outline-none lg:hidden"
            >
              <FaTimes className="text-lg" aria-hidden="true" />
            </button>
          </div>

          {/* Navigation */}
          <nav aria-label="Navigasi Admin" className="px-3.5">
            <ul className="flex flex-col gap-3">
              {navigationItems.map(({ label, href, icon: Icon }) => {
                const isActive =
                  pathname === href || pathname.startsWith(`${href}/`);

                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={() => setIsOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`
                        flex
                        h-[44px]
                        items-center
                        gap-3.5
                        rounded-[10px]
                        px-4
                        text-[15px]
                        font-semibold
                        transition-all
                        duration-150

                        ${
                          isActive
                            ? "border border-white/40 bg-white/15 text-white shadow-xs"
                            : "border border-transparent text-white/90 hover:bg-white/10 hover:text-white"
                        }
                      `}
                    >
                      <Icon
                        className="shrink-0 text-xl"
                        aria-hidden="true"
                      />

                      <span className="whitespace-nowrap">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Logout */}
        <div className="flex justify-center px-6 pb-2">
          <button
            type="button"
            onClick={handleLogout}
            className="
              flex
              cursor-pointer
              items-center
              justify-center
              gap-2.5
              rounded-lg
              px-4
              py-2
              text-base
              font-bold
              text-white
              transition-colors
              duration-150
              hover:bg-white/10
              hover:text-white/90
              focus:outline-none
            "
          >
            <MdLogout
              className="text-2xl"
              aria-hidden="true"
            />

            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export { Sidebar };
