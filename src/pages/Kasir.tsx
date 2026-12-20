import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { rupiah, todayISO } from '../lib/format'
import { printReceipt } from '../lib/printer'
import type { PaymentMethod } from '../types'

export function KasirPage() {
  const { data, refresh } = useApp()
  const products = data.products.filter((item) => item.is_active)
  const workers = data.employees.filter((item) => item.is_active)
  const [productId, setProductId] = useState(products[0]?.id ?? '')
  const [plate, setPlate] = useState('')
  const [worker1, setWorker1] = useState(workers[0]?.id ?? '')
  const [worker2, setWorker2] = useState('')
  const [payment, setPayment] = useState<PaymentMethod>('Cash')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const selected = products.find((item) => item.id === productId)
  const todayRows = useMemo(
    () => data.transactions.filter((item) => item.transacted_on === todayISO()),
    [data.transactions],
  )
  const todayTotal = todayRows.reduce((sum, item) => sum + item.amount, 0)

  const categoryOrder = ['Mobil', 'Motor', 'Series Black', 'Series Latte', 'Series Montblanc', 'Cemilan', 'Makanan']
  const grouped = [...data.categories]
    .sort((a, b) => categoryOrder.indexOf(a.name) - categoryOrder.indexOf(b.name))
    .map((category) => ({
      category,
      items: products.filter((item) => item.category_id === category.id),
    }))
  const selectedCategory = data.categories.find((item) => item.id === selected?.category_id)?.name
  const isSteam = selectedCategory === 'Mobil' || selectedCategory === 'Motor'

  async function checkout() {
    if (!productId) return
    setBusy(true)
    setMessage('')
    try {
      const tx = await db.createTransaction(
        {
          transacted_on: todayISO(),
          plate,
          product_id: productId,
          payment_method: payment,
          worker1_id: isSteam ? worker1 || null : null,
          worker2_id: isSteam ? worker2 || null : null,
          notes: 'Lunas',
        },
        data,
      )
      await refresh()
      setPlate('')
      setMessage(`Tersimpan ${tx.receipt_no}`)
      if (data.settings.auto_print) await printReceipt(tx, data.settings)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Kasir</h2>
            <p className="text-sm text-slate-600">Pilih steam, kopi, atau makanan, lalu cetak struk.</p>
          </div>
          <div className="card py-3">
            <p className="text-xs text-slate-500">Omzet hari ini</p>
            <p className="text-lg font-semibold">{rupiah(todayTotal)}</p>
          </div>
        </div>

        {grouped.map((group) => (
          <div key={group.category.id} className="card">
            <h3 className="mb-3 font-semibold">{group.category.name}</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setProductId(item.id)}
                  className={`rounded-2xl border p-4 text-left ${
                    productId === item.id ? 'border-[#0f3d3e] bg-[#0f3d3e] text-white' : 'border-[#e4d8c4] bg-[#fbf7f0]'
                  }`}
                >
                  <p className="font-semibold">{item.name}</p>
                  <p className="mt-2 text-sm opacity-80">{rupiah(item.price)}</p>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="card h-fit space-y-3 xl:sticky xl:top-4">
        <h3 className="text-lg font-semibold">Checkout</h3>
        <label className="block text-sm">
          Plat / keterangan
          <input className="field mt-1" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="BE 1234 XX" />
        </label>
        {isSteam ? (
          <>
            <label className="block text-sm">
              Pekerja 1
              <select className="field mt-1" value={worker1} onChange={(e) => setWorker1(e.target.value)}>
                <option value="">-</option>
                {workers.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Pekerja 2
              <select className="field mt-1" value={worker2} onChange={(e) => setWorker2(e.target.value)}>
                <option value="">-</option>
                {workers.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>
          </>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          {(['Cash', 'QRIS'] as PaymentMethod[]).map((method) => (
            <button
              key={method}
              onClick={() => setPayment(method)}
              className={`btn ${payment === method ? 'btn-primary' : 'btn-ghost'}`}
            >
              {method}
            </button>
          ))}
        </div>
        <div className="rounded-2xl bg-[#f4efe6] p-4">
          <p className="text-sm text-slate-500">{selected?.name ?? 'Belum pilih layanan'}</p>
          <p className="text-2xl font-semibold">{rupiah(selected?.price ?? 0)}</p>
        </div>
        <button className="btn btn-primary w-full py-4 text-lg" disabled={busy || !productId} onClick={() => void checkout()}>
          {busy ? 'Menyimpan...' : 'Bayar & Cetak Struk'}
        </button>
        {message ? <p className="text-sm text-[#0f3d3e]">{message}</p> : null}
      </section>
    </div>
  )
}
