import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { Pagination, paginate } from '../components/Pagination'
import { monthStart, rupiah, todayISO } from '../lib/format'
import { isSteamCategory } from '../lib/units'
import { buildPayroll } from '../lib/payroll'

export function GajiPage() {
  const { data } = useApp()
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(todayISO())
  const [page, setPage] = useState(1)

  const transactions = useMemo(
    () => data.transactions.filter((item) => item.transacted_on >= from && item.transacted_on <= to && isSteamCategory(item.category_name)),
    [data.transactions, from, to],
  )
  const expenses = useMemo(
    () => data.expenses.filter((item) => item.spent_on >= from && item.spent_on <= to && item.unit !== 'cafe'),
    [data.expenses, from, to],
  )
  const rows = buildPayroll(data.employees, transactions, expenses)
  const totalGaji = rows.reduce((sum, item) => sum + item.gajiPokok, 0)
  const totalHarian = rows.reduce((sum, item) => sum + item.dailyTotal, 0)

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Gaji Pokok</h2>
      <p className="text-sm text-slate-600">Gaji pokok dihitung dari porsi omzet. Jika dikerjakan berdua, omzet dibagi dua. Uang harian dicatat terpisah.</p>
      <div className="card grid gap-3 md:grid-cols-3">
        <input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <p className="self-center font-semibold">Total gaji pokok {rupiah(totalGaji)}</p>
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Pekerja</th><th>Hari kerja</th><th>Uang harian</th><th>Porsi omzet</th><th>Komisi</th><th>Bonus</th><th>Gaji pokok</th>
            </tr>
          </thead>
          <tbody>
            {paginate(rows, page).map((row) => (
              <tr key={row.employee.id}>
                <td>{row.employee.name}</td>
                <td>{row.daysWorked}</td>
                <td>{rupiah(row.dailyTotal)}</td>
                <td>{rupiah(row.omzetShare)}</td>
                <td>{rupiah(row.commission)}</td>
                <td>{rupiah(row.bonus)}</td>
                <td>{rupiah(row.gajiPokok)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={rows.length} onPage={setPage} />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="card"><p className="text-sm text-slate-500">Total uang harian dibayar</p><p className="text-xl font-semibold">{rupiah(totalHarian)}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Total gaji pokok periode ini</p><p className="text-xl font-semibold">{rupiah(totalGaji)}</p></div>
      </div>
    </div>
  )
}
