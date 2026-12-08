**Nama Project:** INVOKS (Inventaris & Booking Kampus)

| No | Nama Lengkap | NIM | Peran |
|---|---|---|---|
| 1 | `Muhammad Mu'taz Syafiq` | `<NIM 253140700111034>` | `<Backend Developer>` |
| 2 | `Cantika Rizky Rahmayanti Putri` | `<NIM 253140700111031>` | `<Frontend Developer>` |
| 3 | `Bilqis Nailatul Muna` | `<NIM 253140707111109>` | `<Frontend Developer>` |

# INVOKS Web Admin (`fe-web`)

Antarmuka web admin untuk sistem peminjaman ruangan dan barang kampus **INVOKS**. Aplikasi ini terhubung langsung ke backend REST API (`backend/`) untuk pengelolaan ruangan, barang inventaris, pemantauan/pemrosesan peminjaman, serta akun admin.

- **Bahasa:** TypeScript (`TSX`)
- **Framework:** Next.js `16.4.6` (App Router, Turbopack)
- **UI Library & Styling:** React `19.3.0`, Tailwind CSS `^4`

---

## 1. Struktur Folder Utama

```text
fe-web/
├── public/
│   └── images/                  # Aset gambar statis (logo, background, fallback)
├── src/
│   ├── app/
│   │   ├── (auth)/              # Rute autentikasi tanpa sidebar
│   │   │   ├── login/           # Halaman login admin
│   │   │   └── forgot-password/ # Alur lupa & reset kata sandi
│   │   ├── (admin)/             # Rute panel admin (menggunakan Sidebar & AdminAuthGuard)
│   │   │   ├── dashboard/       # Ringkasan & navigasi utama admin
│   │   │   ├── ruangan/         # Kelola gedung, lantai, ruangan, fasilitas, arsip/unarchive
│   │   │   ├── barang/          # Kelola kategori, barang, unit fisik, arsip
│   │   │   ├── kelola-peminjaman/ # Kelola transaksi peminjaman ruangan & barang
│   │   │   ├── profil/          # Profil admin & halaman ubah kata sandi
│   │   │   └── layout.tsx       # Layout admin dengan Sidebar & penjaga autentikasi
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/              # Komponen bersama (Sidebar.tsx, AdminAuthGuard.tsx)
│   ├── service/                 # Client pemanggilan REST API (auth, barang, peminjaman, profile, ruangan)
│   ├── types/                   # Definisi tipe TypeScript (api, auth, barang, peminjaman, ruangan)
│   └── utils/                   # Base HTTP client (apiClient.ts) & helper sesi lokal (session.ts)
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 2. Daftar Library / Package Utama

Sesuai `package.json`:

### Dependencies
| Package | Versi | Kegunaan |
|---|---|---|
| `next` | `16.4.6` | Framework React full-stack (App Router) |
| `react`, `react-dom` | `19.3.0` | Library antarmuka pengguna |
| `lucide-react` | `^1.52.0` | Set ikon UI modern |
| `react-icons` | `^5.7.0` | Set ikon tambahan (`react-icons/fa`, dsb.) |

### DevDependencies
| Package | Versi | Kegunaan |
|---|---|---|
| `typescript` | `^5` | Compiler & typecheck TypeScript |
| `tailwindcss`, `@tailwindcss/turbopack` | `^4` | Utility-first CSS framework |
| `eslint`, `eslint-config-next` | `^9`, `16.4.6` | Linting standar Next.js |
| `@types/node`, `@types/react`, `@types/react-dom` | — | Deklarasi tipe TypeScript |

---

## 3. Konfigurasi Environment

Buat file `.env.local` di dalam folder `fe-web/` apabila backend tidak berjalan di alamat default (`http://localhost:5000/api`):

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

| Variabel | Sifat | Default | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Publik (client-side) | `http://localhost:5000/api` | Base URL backend REST API (dibaca di `src/utils/apiClient.ts`) |

> Jangan menyimpan kredensial rahasia, password, atau token API di variabel `NEXT_PUBLIC_*` maupun di dalam repositori. Autentikasi admin dilakukan melalui halaman `/login` menggunakan akun admin dari backend.

---

## 4. Instalasi, Pengembangan, Verifikasi, & Build

Pastikan **Node.js** (LTS) dan **npm** sudah terpasang, serta server backend sudah berjalan:

```bash
# 1. Masuk ke folder fe-web dan instal dependency
cd fe-web
npm install

# 2. Jalankan mode development (http://localhost:3000)
npm run dev
```

### Perintah Verifikasi & Production Build

| Perintah | Fungsi |
|---|---|
| `npx --no-install tsc --noEmit` | Mengecek kesalahan tipe TypeScript tanpa menghasilkan output build |
| `npm run lint` | Menjalankan ESLint pada seluruh proyek web |
| `npm run build` | Membuat bundle production teroptimasi di `.next/` |
| `npm start` | Menjalankan server production setelah `npm run build` |

---

## 5. Halaman & Fitur Utama

| Rute | Halaman | Ringkasan Fitur |
|---|---|---|
| `/login` | Login Admin | Autentikasi admin ke backend (`/api/auth/login`) dan penyimpanan sesi JWT |
| `/forgot-password` | Lupa Kata Sandi | Permintaan & verifikasi OTP serta reset kata sandi |
| `/dashboard` | Dashboard | Halaman penyambutan admin dengan akses cepat modul inventaris |
| `/ruangan` | Kelola Ruangan | Tab per gedung (`KP`, `BNI`, `Dieng`), filter lantai, tambah/edit ruangan (foto, kapasitas, deskripsi, fasilitas), dan arsip/aktifkan kembali |
| `/barang` | Kelola Barang | Tab kategori (`ELEKTRONIK`, `FURNITUR`), tambah/edit barang (foto, nama, kategori, kode unit fisik), info unit tersedia/dipinjam |
| `/kelola-peminjaman` | Kelola Peminjaman | Daftar, detail, pemrosesan/konfirmasi, dan pengembalian peminjaman ruangan & barang |
| `/profil` | Profil Admin | Lihat/ubah data profil & foto admin |
| `/profil/ubah-kata-sandi` | Ubah Kata Sandi | Pembaruan kata sandi akun admin yang sedang login |

---

## 6. Screenshot Web

> Simpan tangkapan layar aplikasi web ke folder `docs/screenshots/` (di dalam `fe-web/` atau arahkan ke folder screenshot root proyek) sebelum pengumpulan.

| Halaman | Screenshot |
|---|---|
| Login Admin | ![Login Admin](docs/screenshots/login.png) |
| Dashboard | ![Dashboard](docs/screenshots/dashboard.png) |
| Kelola Ruangan | ![Kelola Ruangan](docs/screenshots/ruangan.png) |
| Detail / Edit Ruangan | ![Detail Ruangan](docs/screenshots/ruangan-detail.png) |
| Kelola Barang | ![Kelola Barang](docs/screenshots/barang.png) |
| Detail / Edit Barang | ![Detail Barang](docs/screenshots/barang-detail.png) |
| Kelola Peminjaman | ![Kelola Peminjaman](docs/screenshots/kelola-peminjaman.png) |
| Profil & Ubah Kata Sandi | ![Profil Admin](docs/screenshots/profil.png) |
