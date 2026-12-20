# Steam And Beans — Kasir POS

Web kasir steam mobil & motor untuk tablet/HP yang terhubung ke printer struk thermal USB atau Bluetooth.

Menu mengikuti Excel operasional:

- Kasir / kelola transaksi
- Produk (jenis layanan) dan kategori produk
- Pekerja
- Uang harian dan pengeluaran
- Gaji pokok
- Rekap laporan

Data Desember dari `Template_Transaksi_Steam_Mobil_Motor_v4.xlsx` sudah disiapkan sebagai seed.

## Jalankan di komputer / tablet

```bash
npm install
npm run dev
```

Buka alamat yang muncul, lalu di tablet pakai IP komputer yang sama, misalnya `http://192.168.1.10:5173`.

Aplikasi memakai Supabase project `fjzjtpufiujwzmkqgtis`. File `.env` lokal sudah berisi URL dan publishable key.

## Hubungkan printer thermal

1. Tablet/HP dan printer harus bisa saling melihat: USB lewat adapter OTG, atau Bluetooth.
2. Buka **Pengaturan**.
3. Pilih lebar kertas `58 mm` atau `80 mm`.
4. Mode **Cetak lewat browser** memakai dialog cetak tablet. Pilih printer thermal yang sudah terpasang drivernya.
5. Mode **Printer Bluetooth ESC/POS** memakai Chrome Android. Tekan **Hubungkan printer Bluetooth**, lalu setiap transaksi Cash akan mencoba membuka laci kasir jika printer mendukung perintah itu.

## Database Supabase

Schema dan data Excel sudah terpasang di project hosted:

- URL: `https://fjzjtpufiujwzmkqgtis.supabase.co`
- 2 kategori, 6 produk, 3 pekerja
- 109 transaksi, 37 pengeluaran

Sebelum login kasir:

1. Buka [Authentication > Users](https://supabase.com/dashboard/project/fjzjtpufiujwzmkqgtis/auth/users)
2. Buat user kasir pertama (email + password). User pertama otomatis jadi staff.
3. Matikan pendaftaran publik di Authentication settings.
4. Login di aplikasi dengan user itu.

## Hosting

Build production:

```bash
npm run build
```

Hasilnya ada di folder `dist`. Saat deploy ke Vercel atau Netlify, isi environment variable:

```
VITE_SUPABASE_URL=https://fjzjtpufiujwzmkqgtis.supabase.co
VITE_SUPABASE_ANON_KEY=publishable_key_dari_dashboard
```

Lalu tambahkan URL hosting ke **Authentication > URL Configuration**.

## Aturan gaji yang dipakai

Mengikuti sheet Rekap Excel:

- Porsi omzet: kerja sendiri mendapat penuh, kerja berdua dibagi dua.
- Gaji pokok = porsi omzet × 35%.
- Aan mendapat tambahan 5% dari omzet kategori Mobil.
- Uang harian dicatat terpisah: Husain Rp35.000, Aan Rp20.000, Rizky sesuai catatan harian.
