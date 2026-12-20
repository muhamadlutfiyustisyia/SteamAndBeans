import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { cartItems, cartTotal, isSteamProduct, type CartLine } from '../lib/cart'
import * as db from '../lib/db'
import { rupiah, todayISO } from '../lib/format'
import { printReceipt } from '../lib/printer'
import type { Employee, PaymentMethod, Product } from '../types'

export function KasirPage() {
  const { data, refresh } = useApp()
  const products = data.products.filter((item) => item.is_active)
  const workers = data.employees.filter((item) => item.is_active)
  const [cart, setCart] = useState<CartLine[]>([])
  const [activeCategory, setActiveCategory] = useState('Semua')
  const [plate, setPlate] = useState('')
  const [worker1, setWorker1] = useState(workers[0]?.id ?? '')
  const [worker2, setWorker2] = useState('')
  const [payment, setPayment] = useState<PaymentMethod>('Cash')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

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
    .filter((group) => group.items.length > 0)

  const lines = cartItems(cart, products)
  const total = cartTotal(cart, products)
  const hasSteam = lines.some((line) => isSteamProduct(data.categories, line.product))
  const visibleGroups = activeCategory === 'Semua' ? grouped : grouped.filter((group) => group.category.name === activeCategory)

  function qtyOf(productId: string) {
    return cart.find((item) => item.productId === productId)?.qty ?? 0
  }

  function pickProduct(product: Product) {
    const steam = isSteamProduct(data.categories, product)
    setMessage('')
    if (steam) {
      setCart((current) => {
        const cafe = current.filter((line) => {
          const item = products.find((productItem) => productItem.id === line.productId)
          return item && !isSteamProduct(data.categories, item)
        })
        return [{ productId: product.id, qty: 1 }, ...cafe]
      })
      return
    }
    setCart((current) => {
      const existing = current.find((line) => line.productId === product.id)
      if (existing) {
        return current.map((line) => (line.productId === product.id ? { ...line, qty: line.qty + 1 } : line))
      }
      return [...current, { productId: product.id, qty: 1 }]
    })
  }

  function changeQty(productId: string, delta: number) {
    setCart((current) =>
      current
        .map((line) => (line.productId === productId ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0),
    )
  }

  async function checkout() {
    if (!lines.length) return
    setBusy(true)
    setMessage('')
    try {
      const tx = await db.createTransaction(
        {
          transacted_on: todayISO(),
          plate,
          product_id: lines[0].product.id,
          items: lines.map((line) => ({ product_id: line.product.id, qty: line.qty })),
          payment_method: payment,
          worker1_id: hasSteam ? worker1 || null : null,
          worker2_id: hasSteam ? worker2 || null : null,
          notes: 'Lunas',
        },
        data,
      )
      await refresh()
      setCart([])
      setPlate('')
      setMessage(`Tersimpan ${tx.receipt_no}`)
      if (data.settings.auto_print) await printReceipt(tx, data.settings)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.')
    } finally {
      setBusy(false)
    }
  }

  const checkoutPanel = (showItems: boolean) => (
    <CheckoutPanel
      lines={lines}
      total={total}
      plate={plate}
      setPlate={setPlate}
      hasSteam={hasSteam}
      categories={data.categories}
      workers={workers}
      worker1={worker1}
      worker2={worker2}
      setWorker1={setWorker1}
      setWorker2={setWorker2}
      payment={payment}
      setPayment={setPayment}
      busy={busy}
      message={message}
      showItems={showItems}
      onQty={changeQty}
      onCheckout={() => void checkout()}
    />
  )

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
      <section className="min-w-0 space-y-4 pb-44 lg:pb-0">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Kasir</h2>
            <p className="text-sm text-slate-600">Steam bisa dibayar bersama minuman atau makanan. Steam tetap 1 layanan per struk.</p>
          </div>
          <div className="card py-3">
            <p className="text-xs text-slate-500">Omzet hari ini</p>
            <p className="text-lg font-semibold">{rupiah(todayTotal)}</p>
          </div>
        </div>

        <div className="category-scroll sticky top-[4.25rem] z-10 bg-[#f4efe6] py-1 lg:top-0">
          {['Semua', ...grouped.map((group) => group.category.name)].map((name) => (
            <button
              key={name}
              onClick={() => setActiveCategory(name)}
              className={`shrink-0 rounded-full px-3 py-2 text-sm font-semibold ${
                activeCategory === name ? 'bg-[#0f3d3e] text-white' : 'border border-[#e4d8c4] bg-white text-[#0f3d3e]'
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {visibleGroups.map((group) => (
          <div key={group.category.id} className="card">
            <h3 className="mb-3 font-semibold">{group.category.name}</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {group.items.map((item) => {
                const qty = qtyOf(item.id)
                const steam = isSteamProduct(data.categories, item)
                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 text-left ${
                      qty ? 'border-[#0f3d3e] bg-[#0f3d3e] text-white' : 'border-[#e4d8c4] bg-[#fbf7f0]'
                    }`}
                  >
                    <button className="w-full text-left" onClick={() => pickProduct(item)}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold">{item.name}</p>
                        {qty ? <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{steam ? '1' : qty}</span> : null}
                      </div>
                      <p className="mt-2 text-sm opacity-80">{rupiah(item.price)}</p>
                      <p className="mt-1 text-xs opacity-70">{steam ? '1 per transaksi' : qty ? 'Pakai tombol +/- untuk ubah jumlah' : 'Ketuk untuk tambah'}</p>
                    </button>
                    {qty ? (
                      <div className="mt-3 flex items-center justify-between gap-2">
                        {steam ? (
                          <button className="rounded-xl bg-white/15 px-3 py-1.5 text-sm font-semibold" onClick={() => changeQty(item.id, -1)}>
                            Batalkan
                          </button>
                        ) : (
                          <>
                            <button
                              className="rounded-xl bg-white/15 px-3 py-1.5 text-lg font-semibold"
                              onClick={() => changeQty(item.id, -1)}
                            >
                              -
                            </button>
                            <span className="font-semibold">{qty}</span>
                            <button
                              className="rounded-xl bg-white/15 px-3 py-1.5 text-lg font-semibold"
                              onClick={() => changeQty(item.id, 1)}
                            >
                              +
                            </button>
                          </>
                        )}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="card hidden h-fit space-y-3 lg:sticky lg:top-4 lg:block">{checkoutPanel(true)}</section>

      <div className="fixed inset-x-0 bottom-[4.35rem] z-30 border-t border-[#e4d8c4] bg-white/95 p-2 shadow-[0_-8px_24px_rgba(15,61,62,0.08)] backdrop-blur lg:hidden">
        <div className="mb-2 flex w-full items-center justify-between gap-2 text-left">
          <p className="min-w-0 truncate text-sm font-semibold">
            {lines.length
              ? lines.map((line) => `${line.product.name}${line.qty > 1 ? ` x${line.qty}` : ''}`).join(', ')
              : 'Pilih steam atau menu cafe'}
          </p>
          <p className="shrink-0 text-base font-semibold">{rupiah(total)}</p>
        </div>
        {lines.length && hasSteam ? (
          <div className="mb-2 grid grid-cols-3 gap-2">
            <input className="field py-2" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="Plat" />
            <select className="field py-2" value={worker1} onChange={(e) => setWorker1(e.target.value)}>
              <option value="">Pekerja 1</option>
              {workers.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <select className="field py-2" value={worker2} onChange={(e) => setWorker2(e.target.value)}>
              <option value="">Pekerja 2</option>
              {workers.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="grid grid-cols-3 gap-2">
          {(['Cash', 'QRIS'] as PaymentMethod[]).map((method) => (
            <button
              key={method}
              onClick={() => setPayment(method)}
              className={`btn py-2 ${payment === method ? 'btn-primary' : 'btn-ghost'}`}
            >
              {method}
            </button>
          ))}
          <button className="btn btn-primary py-2" disabled={busy || !lines.length} onClick={() => void checkout()}>
            {busy ? '...' : 'Bayar'}
          </button>
        </div>
        {message ? <p className="mt-2 text-sm text-[#0f3d3e]">{message}</p> : null}
      </div>
    </div>
  )
}

function CheckoutPanel({
  lines,
  total,
  plate,
  setPlate,
  hasSteam,
  categories,
  workers,
  worker1,
  worker2,
  setWorker1,
  setWorker2,
  payment,
  setPayment,
  busy,
  message,
  showItems,
  onQty,
  onCheckout,
}: {
  lines: ReturnType<typeof cartItems>
  total: number
  plate: string
  setPlate: (value: string) => void
  hasSteam: boolean
  categories: { id: string; name: string }[]
  workers: Employee[]
  worker1: string
  worker2: string
  setWorker1: (value: string) => void
  setWorker2: (value: string) => void
  payment: PaymentMethod
  setPayment: (value: PaymentMethod) => void
  busy: boolean
  message: string
  showItems: boolean
  onQty: (productId: string, delta: number) => void
  onCheckout: () => void
}) {
  return (
    <>
      <h3 className="text-lg font-semibold">Checkout</h3>
      {showItems ? (
      <div className="space-y-2">
        {lines.length ? (
          lines.map((line) => (
            <div key={line.product.id} className="flex items-center justify-between gap-2 rounded-2xl bg-[#f4efe6] px-3 py-2">
              <div>
                <p className="font-semibold">{line.product.name}</p>
                <p className="text-sm text-slate-500">{rupiah(line.product.price)}</p>
              </div>
              {isSteamProduct(categories, line.product) ? (
                <p className="text-sm font-semibold">1x</p>
              ) : (
                <div className="flex items-center gap-2">
                  <button type="button" className="btn btn-ghost px-3 py-1" onClick={() => onQty(line.product.id, -1)}>-</button>
                  <span className="w-6 text-center font-semibold">{line.qty}</span>
                  <button type="button" className="btn btn-ghost px-3 py-1" onClick={() => onQty(line.product.id, 1)}>+</button>
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500">Belum pilih layanan atau menu.</p>
        )}
      </div>
      ) : null}
      <label className="block text-sm">
        Plat / keterangan
        <input className="field mt-1" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="BE 1234 XX" />
      </label>
      {hasSteam ? (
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
      <div className="hidden grid-cols-2 gap-2 lg:grid">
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
        <p className="text-sm text-slate-500">{lines.length ? `${lines.reduce((sum, line) => sum + line.qty, 0)} item` : 'Belum pilih layanan'}</p>
        <p className="text-2xl font-semibold">{rupiah(total)}</p>
      </div>
      <button className="btn btn-primary hidden w-full py-4 text-lg lg:block" disabled={busy || !lines.length} onClick={onCheckout}>
        {busy ? 'Menyimpan...' : 'Bayar & Cetak Struk'}
      </button>
      {message ? <p className="text-sm text-[#0f3d3e]">{message}</p> : null}
    </>
  )
}
