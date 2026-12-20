import { useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { Pagination, paginate } from '../components/Pagination'
import { rupiah } from '../lib/format'
import type { Product } from '../types'

const emptyForm = { name: '', category_id: '', price: 0, is_active: true, sort_order: 1 }

export function ProdukPage() {
  const { data, refresh } = useApp()
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState<string | null>(null)
  const [page, setPage] = useState(1)

  async function save() {
    await db.saveProduct({ ...form, id: editing ?? undefined, category_id: form.category_id || data.categories[0]?.id })
    setForm(emptyForm)
    setEditing(null)
    await refresh()
  }

  function edit(item: Product) {
    setEditing(item.id)
    setForm({
      name: item.name,
      category_id: item.category_id,
      price: item.price,
      is_active: item.is_active,
      sort_order: item.sort_order,
    })
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Produk / Layanan</h2>
      <div className="card grid gap-3 md:grid-cols-5">
        <input className="field" placeholder="Nama layanan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select className="field" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
          <option value="">Kategori</option>
          {data.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <input className="field" type="number" placeholder="Tarif" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
        <input className="field" type="number" placeholder="Urutan" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
        <button className="btn btn-primary" onClick={() => void save()}>{editing ? 'Update' : 'Tambah'}</button>
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead><tr><th>Layanan</th><th>Kategori</th><th>Tarif</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {paginate(data.products, page).map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{data.categories.find((cat) => cat.id === item.category_id)?.name}</td>
                <td>{rupiah(item.price)}</td>
                <td>{item.is_active ? 'Aktif' : 'Nonaktif'}</td>
                <td><button className="text-[#0f3d3e]" onClick={() => edit(item)}>Ubah</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={data.products.length} onPage={setPage} />
      </div>
    </div>
  )
}
