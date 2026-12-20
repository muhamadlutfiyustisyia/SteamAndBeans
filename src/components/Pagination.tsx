type PaginationProps = {
  page: number
  pageSize?: number
  total: number
  onPage: (page: number) => void
}

export function Pagination({ page, pageSize = 10, total, onPage }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(page, pages)
  if (total === 0) return null

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
      <p className="text-slate-600">
        {Math.min((current - 1) * pageSize + 1, total)}-{Math.min(current * pageSize, total)} dari {total}
      </p>
      <div className="flex gap-2">
        <button className="btn btn-ghost" disabled={current <= 1} onClick={() => onPage(current - 1)}>Sebelumnya</button>
        <span className="self-center">{current}/{pages}</span>
        <button className="btn btn-ghost" disabled={current >= pages} onClick={() => onPage(current + 1)}>Berikutnya</button>
      </div>
    </div>
  )
}

export function paginate<T>(rows: T[], page: number, pageSize = 10) {
  const pages = Math.max(1, Math.ceil(rows.length / pageSize))
  const current = Math.min(Math.max(page, 1), pages)
  return rows.slice((current - 1) * pageSize, current * pageSize)
}
