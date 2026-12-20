import { useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { rupiah } from '../lib/format'
import type { BonusBase, Employee } from '../types'

const emptyForm = {
  name: '',
  daily_allowance: 0,
  commission_rate: 0.35,
  bonus_rate: 0,
  bonus_base: 'none' as BonusBase,
  is_active: true,
}

export function PekerjaPage() {
  const { data, refresh } = useApp()
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<string | null>(null)

  async function save() {
    if (!form.name.trim()) return
    await db.saveEmployee({ ...form, name: form.name.trim(), id: editing ?? undefined })
    setForm(emptyForm)
    setEditing(null)
    await refresh()
  }

  function edit(item: Employee) {
    setEditing(item.id)
    setForm({
      name: item.name,
      daily_allowance: item.daily_allowance,
      commission_rate: item.commission_rate,
      bonus_rate: item.bonus_rate,
      bonus_base: item.bonus_base,
      is_active: item.is_active,
    })
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Pekerja</h2>
      <p className="text-sm text-slate-600">Uang harian, komisi 35%, dan bonus tambahan seperti 5% omzet mobil untuk Aan.</p>
      <div className="card grid gap-3 md:grid-cols-3">
        <input className="field" placeholder="Nama" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className="field" type="number" placeholder="Uang harian" value={form.daily_allowance} onChange={(e) => setForm({ ...form, daily_allowance: Number(e.target.value) })} />
        <input className="field" type="number" step="0.01" placeholder="Komisi" value={form.commission_rate} onChange={(e) => setForm({ ...form, commission_rate: Number(e.target.value) })} />
        <input className="field" type="number" step="0.01" placeholder="Bonus" value={form.bonus_rate} onChange={(e) => setForm({ ...form, bonus_rate: Number(e.target.value) })} />
        <select className="field" value={form.bonus_base} onChange={(e) => setForm({ ...form, bonus_base: e.target.value as BonusBase })}>
          <option value="none">Tanpa bonus</option>
          <option value="mobil">Bonus dari omzet mobil</option>
          <option value="all">Bonus dari semua omzet</option>
        </select>
        <button className="btn btn-primary" onClick={() => void save()}>{editing ? 'Update pekerja' : 'Tambah pekerja'}</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {data.employees.map((item) => (
          <button key={item.id} className="card text-left" onClick={() => edit(item)}>
            <p className="text-lg font-semibold">{item.name}</p>
            <p className="text-sm text-slate-600">Uang harian {rupiah(item.daily_allowance)}</p>
            <p className="text-sm text-slate-600">Gaji pokok {Math.round(item.commission_rate * 100)}%{item.bonus_rate ? ` + ${Math.round(item.bonus_rate * 100)}%` : ''}</p>
          </button>
        ))}
      </div>
    </div>
  )
}
