import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { Pagination, paginate } from '../components/Pagination'
import { formatDate, monthStart, rupiah, todayISO } from '../lib/format'
import type { PaymentMethod } from '../types'

export function UangHarianPage() {
  const { data, refresh } = useApp()
  const [tab, setTab] = useState<'uang_harian' | 'operasional' | 'cafe'>('uang_harian')
  const [page, setPage] = useState(1)
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(todayISO())
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(0)
  const [payment, setPayment] = useState<PaymentMethod>('Cash')
  const [notes, setNotes] = useState('Dibayar tunai dari laci')

  const categories = data.expenseCategories.filter((item) => {
    if (tab === 'uang_harian') return item.kind === 'uang_harian'
    if (tab === 'cafe') return item.unit === 'cafe'
    return item.kind !== 'uang_harian' && item.unit !== 'cafe'
  })
  const rows = useMemo(
    () =>
      data.expenses.filter((item) => {
        if (item.spent_on < from || item.spent_on > to) return false
        if (tab === 'uang_harian') return item.kind === 'uang_harian'
        if (tab === 'cafe') return item.unit === 'cafe'
        return item.kind !== 'uang_harian' && item.unit !== 'cafe'
      }),
    [data.expenses, from, to, tab],
  )

  function pickCategory(id: string) {
    setCategoryId(id)
    const category = data.expenseCategories.find((item) => item.id === id)
    const employee = data.employees.find((item) => item.id === category?.employee_id)
    if (employee) {
      setAmount(employee.daily_allowance)
      setDescription(`Uang harian ${employee.name}`)
    }
  }

  async function save() {
    if (!categoryId) return
    await db.createExpense(
      {
        spent_on: todayISO(),
        expense_category_id: categoryId,
        description,
        amount,
        payment_method: payment,
        notes,
      },
      data,
    )
    setDescription('')
    await refresh()
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Uang Harian & Pengeluaran</h2>
      <div className="flex gap-2">
        <button className={`btn ${tab === 'uang_harian' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('uang_harian')}>Uang harian</button>
        <button className={`btn ${tab === 'operasional' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setTab('operasional'); setPage(1) }}>Steam</button>
        <button className={`btn ${tab === 'cafe' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setTab('cafe'); setPage(1) }}>Cafe</button>
      </div>
      <div className="card grid gap-3 md:grid-cols-2">
        <select className="field" value={categoryId} onChange={(e) => pickCategory(e.target.value)}>
          <option value="">Pilih kategori</option>
          {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <input className="field" placeholder="Keterangan" value={description} onChange={(e) => setDescription(e.target.value)} />
        <input className="field" type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <select className="field" value={payment} onChange={(e) => setPayment(e.target.value as PaymentMethod)}>
          <option>Cash</option>
          <option>QRIS</option>
        </select>
        <input className="field md:col-span-2" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="btn btn-primary" onClick={() => void save()}>Catat pengeluaran</button>
      </div>
      <div className="card grid gap-3 md:grid-cols-3">
        <input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <p className="self-center font-semibold">{rupiah(rows.reduce((sum, item) => sum + item.amount, 0))}</p>
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th><th>Bayar</th><th></th></tr></thead>
          <tbody>
            {paginate(rows, page).map((row) => (
              <tr key={row.id}>
                <td>{formatDate(row.spent_on)}</td>
                <td>{row.category_name}</td>
                <td>{row.description}</td>
                <td>{rupiah(row.amount)}</td>
                <td>{row.payment_method}</td>
                <td><button className="text-red-700" onClick={() => void db.deleteExpense(row.id).then(refresh)}>Hapus</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={rows.length} onPage={setPage} />
      </div>
    </div>
  )
}
