import { NavLink, Outlet } from 'react-router-dom'
import {
  Banknote,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Receipt,
  Settings,
  Tags,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

const ownerLinks = [
  { to: '/', label: 'Kasir', icon: Receipt },
  { to: '/transaksi', label: 'Transaksi', icon: ClipboardList },
  { to: '/produk', label: 'Produk', icon: Boxes },
  { to: '/kategori', label: 'Kategori', icon: Tags },
  { to: '/pekerja', label: 'Pekerja', icon: Users },
  { to: '/uang-harian', label: 'Uang Harian', icon: Wallet },
  { to: '/gaji', label: 'Gaji Pokok', icon: Banknote },
  { to: '/laporan', label: 'Laporan', icon: LayoutDashboard },
  { to: '/users', label: 'User', icon: UserCog },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]

const kasirLinks = ownerLinks.filter((link) => link.to === '/' || link.to === '/transaksi' || link.to === '/pengaturan')

export function Layout() {
  const { data, supabaseMode, logout, isOwner, role } = useApp()
  const links = isOwner ? ownerLinks : kasirLinks

  return (
    <div className="min-h-dvh overflow-x-hidden bg-[#f4efe6] text-[#1c2b2b]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col bg-[#0f3d3e] text-white lg:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d7c4a3]">Coffee & Steam</p>
          <h1 className="mt-1 text-xl font-semibold">{data.settings.shop_name}</h1>
          <p className="mt-2 text-xs text-white/70">{role === 'owner' ? 'Owner' : 'Kasir'}</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                  isActive ? 'bg-[#d7c4a3] text-[#0f3d3e]' : 'text-white/80 hover:bg-white/10'
                }`
              }
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4 text-xs text-white/70">
          {supabaseMode ? 'Terhubung Supabase' : 'Mode lokal — data Excel sudah diimpor'}
          {supabaseMode ? (
            <button className="mt-3 w-full rounded-xl bg-white/10 px-3 py-2 text-left text-sm text-[#d7c4a3]" onClick={() => void logout()}>
              Keluar
            </button>
          ) : null}
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e4d8c4] bg-[#f4efe6]/90 px-4 py-3 backdrop-blur lg:hidden">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#8a6a3d]">Kasir POS</p>
            <h1 className="text-lg font-semibold">{data.settings.shop_name}</h1>
          </div>
          {supabaseMode ? (
            <button className="btn btn-ghost" onClick={() => void logout()}>Keluar</button>
          ) : null}
        </header>
        <main className="min-w-0 px-4 py-4 pb-28 lg:px-6 lg:pb-6">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex overflow-x-auto border-t border-[#e4d8c4] bg-white lg:hidden">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) =>
              `flex min-w-20 flex-col items-center gap-1 px-2 py-2 text-[11px] ${isActive ? 'text-[#0f3d3e]' : 'text-slate-500'}`
            }
          >
            <link.icon size={18} />
            {link.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
