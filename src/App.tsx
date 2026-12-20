import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useApp } from './context/AppContext'
import { GajiPage } from './pages/Gaji'
import { KasirPage } from './pages/Kasir'
import { KategoriPage } from './pages/Kategori'
import { LaporanPage } from './pages/Laporan'
import { LoginPage } from './pages/Login'
import { PekerjaPage } from './pages/Pekerja'
import { PengaturanPage } from './pages/Pengaturan'
import { ProdukPage } from './pages/Produk'
import { TransaksiPage } from './pages/Transaksi'
import { UangHarianPage } from './pages/UangHarian'
import { UsersPage } from './pages/Users'

function OwnerOnly({ children }: { children: ReactNode }) {
  const { isOwner } = useApp()
  if (!isOwner) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { loading, error, authed, supabaseMode } = useApp()

  if (loading) {
    return <div className="grid min-h-dvh place-items-center">Memuat data kasir...</div>
  }

  if (import.meta.env.PROD && !supabaseMode) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#1a120e] p-6 text-[#f7efe4]">
        <div className="max-w-md space-y-3">
          <h1 className="text-2xl font-semibold">Supabase belum terhubung</h1>
          <p>Isi environment variable `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di Vercel, lalu deploy ulang.</p>
        </div>
      </div>
    )
  }

  if (supabaseMode && !authed) return <LoginPage />

  return (
    <>
      {error ? <div className="bg-red-100 px-4 py-2 text-sm text-red-800">{error}</div> : null}
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<KasirPage />} />
          <Route path="/transaksi" element={<TransaksiPage />} />
          <Route path="/produk" element={<OwnerOnly><ProdukPage /></OwnerOnly>} />
          <Route path="/kategori" element={<OwnerOnly><KategoriPage /></OwnerOnly>} />
          <Route path="/pekerja" element={<OwnerOnly><PekerjaPage /></OwnerOnly>} />
          <Route path="/uang-harian" element={<OwnerOnly><UangHarianPage /></OwnerOnly>} />
          <Route path="/gaji" element={<OwnerOnly><GajiPage /></OwnerOnly>} />
          <Route path="/laporan" element={<OwnerOnly><LaporanPage /></OwnerOnly>} />
          <Route path="/users" element={<OwnerOnly><UsersPage /></OwnerOnly>} />
          <Route path="/pengaturan" element={<PengaturanPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  )
}
