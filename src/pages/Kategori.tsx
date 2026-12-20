import { useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'

export function KategoriPage() {
  const { data, refresh } = useApp()
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState('')

  async function save() {
    if (!name.trim()) return
    await db.saveCategory(name.trim(), editing ?? undefined)
    setName('')
    setEditing(null)
    await refresh()
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Kategori Produk</h2>
      <div className="card flex gap-3">
        <input className="field" placeholder="Contoh: Mobil" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary" onClick={() => void save()}>{editing ? 'Update' : 'Tambah'}</button>
      </div>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        {data.categories.map((item) => (
          <div key={item.id} className="card flex items-center justify-between">
            <div>
              <p className="font-semibold">{item.name}</p>
              <p className="text-sm text-slate-500">{data.products.filter((product) => product.category_id === item.id).length} layanan</p>
            </div>
            <div className="space-x-3">
              <button onClick={() => { setEditing(item.id); setName(item.name) }}>Ubah</button>
              <button className="text-red-700" onClick={() => void db.deleteCategory(item.id).then(refresh).catch((err) => setError(err.message))}>Hapus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
