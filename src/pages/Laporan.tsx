import { useMemo, useState } from 'react'
import { Pagination, paginate } from '../components/Pagination'
import { useApp } from '../context/AppContext'
import { monthStart, rupiah, todayISO } from '../lib/format'
import { buildPayroll } from '../lib/payroll'
import { fallbackItems, unitAmount } from '../lib/cart'
import { isSteamCategory } from '../lib/units'

export function LaporanPage() {
  const { data } = useApp()
  const [tab, setTab] = useState<'steam' | 'cafe'>('steam')
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(todayISO())
  const [page, setPage] = useState(1)

  const transactions = useMemo(
    () => data.transactions.filter((item) => item.transacted_on >= from && item.transacted_on <= to),
    [data.transactions, from, to],
  )
  const expenses = useMemo(
    () => data.expenses.filter((item) => item.spent_on >= from && item.spent_on <= to),
    [data.expenses, from, to],
  )

  const steamExp = expenses.filter((item) => item.unit !== 'cafe')
  const cafeExp = expenses.filter((item) => item.unit === 'cafe')

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Rekap & Laporan</h2>
      <div className="flex gap-2">
        <button className={`btn ${tab === 'steam' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setTab('steam'); setPage(1) }}>Laporan Steam</button>
        <button className={`btn ${tab === 'cafe' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => { setTab('cafe'); setPage(1) }}>Laporan Cafe</button>
      </div>
      <div className="card grid gap-3 md:grid-cols-2">
        <input className="field" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input className="field" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {tab === 'steam' ? (
        <SteamReport data={data} transactions={transactions} expenses={steamExp} page={page} onPage={setPage} />
      ) : (
        <CafeReport products={data.products} transactions={transactions} expenses={cafeExp} page={page} onPage={setPage} />
      )}
    </div>
  )
}

function SteamReport({
  data,
  transactions,
  expenses,
  page,
  onPage,
}: {
  data: ReturnType<typeof useApp>['data']
  transactions: ReturnType<typeof useApp>['data']['transactions']
  expenses: ReturnType<typeof useApp>['data']['expenses']
  page: number
  onPage: (page: number) => void
}) {
  const cashIn = transactions.filter((item) => item.payment_method === 'Cash').reduce((s, i) => s + unitAmount(i, 'steam'), 0)
  const qrisIn = transactions.filter((item) => item.payment_method === 'QRIS').reduce((s, i) => s + unitAmount(i, 'steam'), 0)
  const daily = expenses.filter((item) => item.kind === 'uang_harian').reduce((s, i) => s + i.amount, 0)
  const operasional = expenses.filter((item) => item.kind === 'operasional').reduce((s, i) => s + i.amount, 0)
  const lain = expenses.filter((item) => item.kind === 'lain').reduce((s, i) => s + i.amount, 0)
  const kotor = cashIn + qrisIn
  const bersih = kotor - daily - operasional - lain
  const payroll = buildPayroll(data.employees, transactions, expenses)
  const gaji = payroll.reduce((s, i) => s + i.gajiPokok, 0)
  const products = data.products.filter((item) => isSteamCategory(data.categories.find((cat) => cat.id === item.category_id)?.name ?? ''))

  return (
    <>
      <div className="grid gap-3 md:grid-cols-4">
        <Stat label="Pemasukan steam" value={kotor} />
        <Stat label="Pengeluaran steam" value={daily + operasional + lain} />
        <Stat label="Gaji karyawan" value={gaji} />
        <Stat label="Laba steam" value={bersih - gaji} />
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead><tr><th>Pos</th><th>Nominal</th></tr></thead>
          <tbody>
            <tr><td>Pendapatan kotor</td><td>{rupiah(kotor)}</td></tr>
            <tr><td>Cash</td><td>{rupiah(cashIn)}</td></tr>
            <tr><td>QRIS</td><td>{rupiah(qrisIn)}</td></tr>
            <tr><td>Uang harian</td><td>{rupiah(daily)}</td></tr>
            <tr><td>Operasional</td><td>{rupiah(operasional)}</td></tr>
            <tr><td>Lain-lain</td><td>{rupiah(lain)}</td></tr>
            <tr><td>Sisa saldo</td><td>{rupiah(bersih)}</td></tr>
            <tr><td>Gaji pokok</td><td>{rupiah(gaji)}</td></tr>
            <tr><td>Laba setelah gaji pokok</td><td>{rupiah(bersih - gaji)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="card table-wrap">
        <h3 className="mb-3 font-semibold">Gaji karyawan</h3>
        <table className="data">
          <thead><tr><th>Pekerja</th><th>Uang harian</th><th>Porsi omzet</th><th>Gaji pokok</th></tr></thead>
          <tbody>
            {paginate(payroll, page).map((row) => (
              <tr key={row.employee.id}>
                <td>{row.employee.name}</td>
                <td>{rupiah(row.dailyTotal)}</td>
                <td>{rupiah(row.omzetShare)}</td>
                <td>{rupiah(row.gajiPokok)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={payroll.length} onPage={onPage} />
      </div>
      <ProductTable products={products} transactions={transactions} page={page} onPage={onPage} />
    </>
  )
}

function CafeReport({
  products,
  transactions,
  expenses,
  page,
  onPage,
}: {
  products: ReturnType<typeof useApp>['data']['products']
  transactions: ReturnType<typeof useApp>['data']['transactions']
  expenses: ReturnType<typeof useApp>['data']['expenses']
  page: number
  onPage: (page: number) => void
}) {
  const cashIn = transactions.filter((item) => item.payment_method === 'Cash').reduce((s, i) => s + unitAmount(i, 'cafe'), 0)
  const qrisIn = transactions.filter((item) => item.payment_method === 'QRIS').reduce((s, i) => s + unitAmount(i, 'cafe'), 0)
  const keluar = expenses.reduce((s, i) => s + i.amount, 0)
  const kotor = cashIn + qrisIn
  const cafeProducts = products.filter((item) => !['Mobil Kecil', 'Mobil Sedang', 'Mobil Besar', 'Mobil Jumbo', 'Motor Kecil', 'Motor Besar'].includes(item.name))

  return (
    <>
      <div className="grid gap-3 md:grid-cols-3">
        <Stat label="Pemasukan cafe" value={kotor} />
        <Stat label="Pengeluaran cafe" value={keluar} />
        <Stat label="Sisa cafe" value={kotor - keluar} />
      </div>
      <div className="card table-wrap">
        <table className="data">
          <thead><tr><th>Pos</th><th>Nominal</th></tr></thead>
          <tbody>
            <tr><td>Pemasukan cash</td><td>{rupiah(cashIn)}</td></tr>
            <tr><td>Pemasukan QRIS</td><td>{rupiah(qrisIn)}</td></tr>
            <tr><td>Total pemasukan</td><td>{rupiah(kotor)}</td></tr>
            <tr><td>Total pengeluaran</td><td>{rupiah(keluar)}</td></tr>
            <tr><td>Sisa</td><td>{rupiah(kotor - keluar)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="card table-wrap">
        <h3 className="mb-3 font-semibold">Pengeluaran cafe</h3>
        <table className="data">
          <thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Nominal</th></tr></thead>
          <tbody>
            {paginate(expenses, page).map((row) => (
              <tr key={row.id}>
                <td>{row.spent_on}</td>
                <td>{row.category_name}</td>
                <td>{row.description}</td>
                <td>{rupiah(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={expenses.length} onPage={onPage} />
      </div>
      <ProductTable products={cafeProducts} transactions={transactions} page={page} onPage={onPage} />
    </>
  )
}

function ProductTable({
  products,
  transactions,
  page,
  onPage,
}: {
  products: ReturnType<typeof useApp>['data']['products']
  transactions: ReturnType<typeof useApp>['data']['transactions']
  page: number
  onPage: (page: number) => void
}) {
  return (
    <div className="card table-wrap">
      <table className="data">
        <thead><tr><th>Menu</th><th>Unit</th><th>Cash</th><th>QRIS</th><th>Total</th></tr></thead>
        <tbody>
          {paginate(products, page).map((product) => {
            let unit = 0
            let cash = 0
            let qris = 0
            for (const tx of transactions) {
              for (const line of fallbackItems(tx)) {
                if (line.product_id !== product.id && line.product_name !== product.name) continue
                unit += line.qty
                if (tx.payment_method === 'Cash') cash += line.amount
                else qris += line.amount
              }
            }
            return (
              <tr key={product.id}>
                <td>{product.name}</td>
                <td>{unit}</td>
                <td>{rupiah(cash)}</td>
                <td>{rupiah(qris)}</td>
                <td>{rupiah(cash + qris)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <Pagination page={page} total={products.length} onPage={onPage} />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-xl font-semibold">{rupiah(value)}</p>
    </div>
  )
}
