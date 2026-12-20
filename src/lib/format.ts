export function rupiah(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0)
}

export function todayISO() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10)
}

export function formatDate(iso: string) {
  if (!iso) return '-'
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function monthStart(iso = todayISO()) {
  return `${iso.slice(0, 7)}-01`
}

export function workStatus(worker1?: string | null, worker2?: string | null) {
  const a = worker1 && worker1 !== '-' ? worker1 : null
  const b = worker2 && worker2 !== '-' ? worker2 : null
  if (a && b && a !== b) return 'Berdua' as const
  if (a || b) return 'Sendiri' as const
  return 'Belum Diisi' as const
}

export function uid() {
  return crypto.randomUUID()
}
