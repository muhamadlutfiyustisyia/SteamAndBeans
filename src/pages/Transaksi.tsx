import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { formatDate, monthStart, rupiah, todayISO } from '../lib/format'
import { Pagination, paginate } from '../components/Pagination'
import { printReceipt } from '../lib/printer'
import type { PaymentMethod, Transaction } from '../types'

export function TransaksiPage() {
  const { data, refresh, isOwner } = useApp()
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(todayISO())
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [page, setPage] = useState(1)

  const rows = useMemo(
    () =>
      data.transactions
        .filter((item) => item.transacted_on >= from && item.transacted_on <= to)
        .sort((a, b) => {
          const byDate = b.transacted_on.localeCompare(a.transacted_on)
          if (byDate !== 0) return byDate
          return b.created_at.localeCompare(a.created_at) || b.receipt_no.localeCompare(a.receipt_no)
        }),
    [data.transactions, from, to],
  )

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">Kelola Transaksi</h2>
        <p className="text-sm text-slate-600">Riwayat steam, metode bayar, dan porsi pekerja.</p>
      </div>
      <div className="card grid gap-3 md:grid-cols-3">
        <label className="text-sm">Dari<input className="field mt-1" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm">Sampai<input className="field mt-1" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <div className="flex items-end"><p className="font-semibold">{rows.length} transaksi · {rupiah(rows.reduce((s, r) => s + r.amount, 0))}</p></div>
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Tanggal</th><th>Struk</th><th>Plat</th><th>Layanan</th><th>Bayar</th><th>Pekerja</th><th>Status</th><th>Nominal</th><th></th>
            </tr>
          </thead>
          <tbody>
            {paginate(rows, page).map((row) => (
              <tr key={row.id}>
                <td>{formatDate(row.transacted_on)}</td>
                <td>{row.receipt_no}</td>
                <td>{row.plate || '-'}</td>
                <td>{row.product_name}</td>
                <td>{row.payment_method}</td>
                <td>{[row.worker1_name, row.worker2_name].filter(Boolean).join(' & ') || '-'}</td>
                <td>{row.work_status}</td>
                <td>{rupiah(row.amount)}</td>
                <td className="space-x-2">
                  <button className="text-[#0f3d3e]" onClick={() => void printReceipt(row, data.settings, false)}>Cetak</button>
                  {isOwner ? (
                    <>
                      <button className="text-[#0f3d3e]" onClick={() => setEditing(row)}>Ubah</button>
                      <button className="text-red-700" onClick={() => void db.deleteTransaction(row.id).then(refresh)}>Hapus</button>
                    </>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={rows.length} onPage={setPage} />
      </div>
      {isOwner && editing ? <EditModal tx={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  )
}

function EditModal({ tx, onClose }: { tx: Transaction; onClose: () => void }) {
  const { data, refresh } = useApp()
  const [form, setForm] = useState({
    transacted_on: tx.transacted_on,
    plate: tx.plate,
    product_id: tx.product_id ?? data.products[0]?.id ?? '',
    payment_method: tx.payment_method,
    worker1_id: tx.worker1_id ?? '',
    worker2_id: tx.worker2_id ?? '',
    notes: tx.notes,
  })

  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-black/40 p-4">
      <div className="card w-full max-w-lg space-y-3">
        <h3 className="text-lg font-semibold">Ubah {tx.receipt_no}</h3>
        <input className="field" type="date" value={form.transacted_on} onChange={(e) => setForm({ ...form, transacted_on: e.target.value })} />
        <input className="field" value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value })} />
        {(tx.items?.length ?? 0) > 1 ? (
          <div className="rounded-2xl bg-[#f4efe6] p-3 text-sm">
            {(tx.items ?? []).map((item) => (
              <p key={item.id}>{item.qty}x {item.product_name}</p>
            ))}
          </div>
        ) : (
          <select className="field" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
            {data.products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        )}
        <select className="field" value={form.worker1_id} onChange={(e) => setForm({ ...form, worker1_id: e.target.value })}>
          <option value="">Pekerja 1</option>
          {data.employees.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select className="field" value={form.worker2_id} onChange={(e) => setForm({ ...form, worker2_id: e.target.value })}>
          <option value="">Pekerja 2</option>
          {data.employees.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select className="field" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value as PaymentMethod })}>
          <option>Cash</option>
          <option>QRIS</option>
        </select>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={() => void db.updateTransaction(tx.id, { ...form, worker1_id: form.worker1_id || null, worker2_id: form.worker2_id || null }, data).then(refresh).then(onClose)}>Simpan</button>
          <button className="btn btn-ghost" onClick={onClose}>Batal</button>
        </div>
      </div>
    </div>
  )
}
