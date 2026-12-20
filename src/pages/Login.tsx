import { useState } from 'react'
import { useApp } from '../context/AppContext'

export function LoginPage() {
  const { login } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  return (
    <div className="min-h-dvh bg-[#1a120e] text-[#f7efe4] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative overflow-hidden px-6 py-10 lg:px-12 lg:py-16">
        <div className="absolute -left-16 top-10 h-56 w-56 rounded-full bg-[#c9844a]/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-[#0f3d3e]/50 blur-3xl" />
        <p className="relative text-xs uppercase tracking-[0.35em] text-[#d7c4a3]">Coffee / Sips / Bites</p>
        <h1 className="relative mt-4 max-w-lg font-serif text-5xl leading-tight lg:text-6xl">Steam And Beans</h1>
        <p className="relative mt-4 max-w-md text-base text-[#e7d7c3]">
          Kasir untuk steam mobil, steam motor, kopi, cemilan, dan makanan. Satu tempat, satu struk.
        </p>
        <div className="relative mt-8 grid max-w-lg grid-cols-2 gap-3">
          {[
            ['Steam Mobil', 'Cuci cepat, hasil kinclong'],
            ['Steam Motor', 'Harian dan akhir pekan'],
            ['Kopi & Latte', 'Black, latte, montblanc'],
            ['Bites', 'Cemilan dan makanan hangat'],
          ].map(([title, note]) => (
            <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-sm text-[#d7c4a3]">{note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid place-items-center px-4 py-8 lg:bg-[#241812]">
        <form
          className="w-full max-w-md space-y-4 rounded-[2rem] border border-[#e4d3bb] bg-[#f7efe4] p-6 text-[#1c2b2b] shadow-2xl"
          onSubmit={(event) => {
            event.preventDefault()
            setError('')
            setBusy(true)
            void login(email, password)
              .catch((err) => setError(err.message))
              .finally(() => setBusy(false))
          }}
        >
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-[#8a6a3d]">Masuk kasir</p>
            <h2 className="mt-2 text-3xl font-semibold">Selamat datang</h2>
            <p className="mt-2 text-sm text-slate-600">Pakai akun owner atau kasir yang sudah didaftarkan.</p>
          </div>
          <label className="block text-sm">
            Email
            <input className="field mt-1" type="email" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm">
            Password
            <input className="field mt-1" type="password" placeholder="Password akun" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy ? 'Masuk...' : 'Masuk ke kasir'}
          </button>
        </form>
      </section>
    </div>
  )
}
