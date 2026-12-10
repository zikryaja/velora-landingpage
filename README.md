# Velora Landing Page

Frontend publik dengan React, Vite, TypeScript, dan Tailwind CSS. Repo ini menampung landing page bilingual, katalog/detail kamar, pencarian ketersediaan, booking tanpa akun, pelacakan reservasi, dan invoice final publik yang dibuka dengan kode serta token pelacakan. Data konten, tipe kamar, harga, quote, alokasi, status, dan invoice diambil dari Velora API.

Hero memakai `public/velora-dusk.jpg`, ilustrasi arsitektur hotel fiktif yang dibuat untuk dashboard dan disalin ke repo ini. Gambar tersebut bukan foto properti hotel nyata. Acuan visual R01 yang disebut PRD belum tersedia, jadi komposisi landing ini mengikuti token Velora serta kebutuhan narasi dan booking, bukan klaim kecocokan pixel.

Landing memakai tema terang sebagai default, dengan pilihan tema dan bahasa Indonesia/Inggris yang disimpan per browser bersama dashboard. Katalog kamar menampilkan galeri gambar dan teks alternatif dari API; saat belum ada tipe kamar terbit, halaman menampilkan empty state dan tidak membuat data contoh. Foto CMS pada hero dan bagian editorial hanya ditampilkan setelah revisi diterbitkan. Bila CMS hero belum memiliki foto, halaman memakai gambar ilustrasi Velora.

Gunakan Node.js 24 LTS. Jalankan dari folder repo ini.

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
npm.cmd run dev
```

Buka `http://localhost:5174`. Proxy Vite meneruskan `/api` ke Velora API di `http://127.0.0.1:3000`.
