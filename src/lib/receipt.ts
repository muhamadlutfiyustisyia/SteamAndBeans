import type { ShopSettings, Transaction } from '../types'
import { fallbackItems } from './cart'
import { formatDate, rupiah } from './format'

export function receiptText(tx: Transaction, settings: ShopSettings) {
  const width = settings.receipt_width === '80' ? 42 : 32
  const line = '='.repeat(width)
  const thin = '-'.repeat(width)
  const workers = workerLabel(tx)
  return [
    center(settings.shop_name.toUpperCase(), width),
    center('STEAM MOBIL & MOTOR', width),
    line,
    pair('No. Struk', tx.receipt_no, width),
    pair('Tanggal', formatReceiptTime(tx), width),
    pair('Plat', tx.plate || '-', width),
    thin,
    ...fallbackItems(tx).map((item) => pair(`${item.qty}x ${item.product_name}`, rupiah(item.amount), width)),
    pair('Kategori', tx.category_name, width),
    pair('Pekerja', workers, width),
    pair('Status', tx.work_status, width),
    pair('Bayar', tx.payment_method, width),
    line,
    pair('TOTAL', rupiah(tx.amount), width),
    line,
    center((tx.notes || 'LUNAS').toUpperCase(), width),
    center('Terima kasih', width),
    center('Simpan struk ini', width),
    '',
    '',
  ].join('\n')
}

export function receiptHtml(tx: Transaction, settings: ShopSettings) {
  const width = settings.receipt_width === '80' ? '80mm' : '58mm'
  const workers = workerLabel(tx)
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(tx.receipt_no)}</title>
  <style>
    @page { size: ${width} auto; margin: 3mm; }
    * { box-sizing: border-box; }
    body {
      width: ${width};
      margin: 0 auto;
      color: #111;
      font-family: "Courier New", ui-monospace, monospace;
      background: #fff;
    }
    .sheet { padding: 2mm 1mm 4mm; }
    .brand { text-align: center; }
    .brand h1 { margin: 0; font-size: 16px; letter-spacing: 0.08em; }
    .brand p { margin: 2px 0 0; font-size: 11px; }
    .rule { border: 0; border-top: 1px dashed #222; margin: 8px 0; }
    .rule.strong { border-top: 2px solid #111; }
    .row { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; margin: 3px 0; }
    .row span:last-child { text-align: right; font-weight: 700; }
    .service { text-align: center; margin: 8px 0; }
    .service strong { display: block; font-size: 14px; }
    .total { display: flex; justify-content: space-between; align-items: baseline; margin-top: 6px; }
    .total span { font-size: 12px; }
    .total strong { font-size: 18px; }
    .paid {
      margin: 10px auto 6px;
      width: fit-content;
      border: 2px solid #111;
      padding: 3px 10px;
      font-weight: 700;
      letter-spacing: 0.12em;
    }
    .foot { text-align: center; font-size: 11px; margin: 2px 0; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="brand">
      <h1>${escapeHtml(settings.shop_name.toUpperCase())}</h1>
      <p>Steam Mobil & Motor</p>
    </div>
    <hr class="rule strong" />
    <div class="row"><span>No. Struk</span><span>${escapeHtml(tx.receipt_no)}</span></div>
    <div class="row"><span>Tanggal</span><span>${escapeHtml(formatReceiptTime(tx))}</span></div>
    <div class="row"><span>Plat</span><span>${escapeHtml(tx.plate || '-')}</span></div>
    <hr class="rule" />
    <div class="service">
      ${fallbackItems(tx)
        .map(
          (item) =>
            `<div class="row"><span>${escapeHtml(`${item.qty}x ${item.product_name}`)}</span><span>${escapeHtml(rupiah(item.amount))}</span></div>`,
        )
        .join('')}
      <div>${escapeHtml(tx.category_name)} · ${escapeHtml(tx.work_status)}</div>
    </div>
    <div class="row"><span>Pekerja</span><span>${escapeHtml(workers)}</span></div>
    <div class="row"><span>Bayar</span><span>${escapeHtml(tx.payment_method)}</span></div>
    <hr class="rule strong" />
    <div class="total"><span>TOTAL</span><strong>${rupiah(tx.amount)}</strong></div>
    <div class="paid">${escapeHtml((tx.notes || 'LUNAS').toUpperCase())}</div>
    <p class="foot">Terima kasih</p>
    <p class="foot">Simpan struk ini sebagai bukti bayar</p>
  </div>
</body>
</html>`
}

export function escPosBytes(tx: Transaction, settings: ShopSettings, openDrawer: boolean) {
  const encoder = new TextEncoder()
  const width = settings.receipt_width === '80' ? 42 : 32
  const workers = workerLabel(tx)
  const chunks: number[] = [
    0x1b, 0x40,
    0x1b, 0x61, 0x01,
    0x1b, 0x45, 0x01,
    0x1d, 0x21, 0x11,
  ]
  chunks.push(...encoder.encode(`${settings.shop_name.toUpperCase()}\n`))
  chunks.push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00)
  chunks.push(...encoder.encode('Steam Mobil & Motor\n'))
  chunks.push(...encoder.encode(`${'='.repeat(width)}\n`))
  chunks.push(0x1b, 0x61, 0x00)
  chunks.push(...encoder.encode(`${pair('No. Struk', tx.receipt_no, width)}\n`))
  chunks.push(...encoder.encode(`${pair('Tanggal', formatReceiptTime(tx), width)}\n`))
  chunks.push(...encoder.encode(`${pair('Plat', tx.plate || '-', width)}\n`))
  chunks.push(...encoder.encode(`${'-'.repeat(width)}\n`))
  chunks.push(0x1b, 0x45, 0x01)
  for (const item of fallbackItems(tx)) {
    chunks.push(...encoder.encode(`${pair(`${item.qty}x ${item.product_name}`, rupiah(item.amount), width)}\n`))
  }
  chunks.push(0x1b, 0x45, 0x00)
  chunks.push(...encoder.encode(`${pair('Kategori', tx.category_name, width)}\n`))
  chunks.push(...encoder.encode(`${pair('Pekerja', workers, width)}\n`))
  chunks.push(...encoder.encode(`${pair('Status', tx.work_status, width)}\n`))
  chunks.push(...encoder.encode(`${pair('Bayar', tx.payment_method, width)}\n`))
  chunks.push(...encoder.encode(`${'='.repeat(width)}\n`))
  chunks.push(0x1b, 0x61, 0x01, 0x1b, 0x45, 0x01, 0x1d, 0x21, 0x11)
  chunks.push(...encoder.encode(`${rupiah(tx.amount)}\n`))
  chunks.push(0x1d, 0x21, 0x00, 0x1b, 0x45, 0x00)
  chunks.push(...encoder.encode(`${(tx.notes || 'LUNAS').toUpperCase()}\n`))
  chunks.push(...encoder.encode('Terima kasih\n\n\n'))
  chunks.push(0x1d, 0x56, 0x00)
  if (openDrawer) chunks.push(0x1b, 0x70, 0x00, 0x19, 0xfa)
  return new Uint8Array(chunks)
}

function workerLabel(tx: Transaction) {
  return [tx.worker1_name, tx.worker2_name].filter(Boolean).join(' & ') || '-'
}

function formatReceiptTime(tx: Transaction) {
  const date = formatDate(tx.transacted_on)
  if (!tx.created_at) return date
  const stamp = new Date(tx.created_at)
  if (Number.isNaN(stamp.getTime())) return date
  const time = stamp.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  return `${date} ${time}`
}

function pair(label: string, value: string, width: number) {
  const right = value.slice(0, Math.max(8, width - label.length - 1))
  const space = Math.max(1, width - label.length - right.length)
  return `${label}${' '.repeat(space)}${right}`
}

function center(value: string, width: number) {
  if (value.length >= width) return value.slice(0, width)
  const pad = Math.floor((width - value.length) / 2)
  return `${' '.repeat(pad)}${value}`
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
