import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { Pagination, paginate } from '../components/Pagination'
import type { StaffRole, StaffUser } from '../types'

export function UsersPage() {
  const { isOwner } = useApp()
  const [users, setUsers] = useState<StaffUser[]>([])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<StaffRole>('kasir')
  const [message, setMessage] = useState('')
  const [page, setPage] = useState(1)

  async function load() {
    setUsers(await db.listStaffUsers())
  }

  useEffect(() => {
    if (isOwner) void load().catch((err) => setMessage(err.message))
  }, [isOwner])

  if (!isOwner) return <p>Hanya owner yang boleh membuka manajemen user.</p>

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-semibold">Manajemen User</h2>
        <p className="text-sm text-slate-600">Owner bisa kelola semua menu. Kasir hanya kasir, transaksi, dan pengaturan printer.</p>
      </div>
      <div className="card grid gap-3 md:grid-cols-4">
        <input className="field" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" type="password" placeholder="Password minimal 6 karakter" value={password} onChange={(e) => setPassword(e.target.value)} />
        <select className="field" value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
          <option value="kasir">Kasir</option>
          <option value="owner">Owner</option>
        </select>
        <button
          className="btn btn-primary"
          onClick={() =>
            void db.createStaffUser(email, password, role)
              .then(() => {
                setEmail('')
                setPassword('')
                setMessage('User berhasil dibuat.')
                return load()
              })
              .catch((err) => setMessage(err.message))
          }
        >
          Tambah user
        </button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}
      <div className="card table-wrap">
        <table className="data">
          <thead>
            <tr><th>Email</th><th>Role</th><th></th></tr>
          </thead>
          <tbody>
            {paginate(users, page).map((user) => (
              <tr key={user.user_id}>
                <td>{user.email}</td>
                <td>
                  <select
                    className="field"
                    value={user.role}
                    onChange={(e) =>
                      void db.updateStaffRole(user.user_id, e.target.value as StaffRole)
                        .then(load)
                        .catch((err) => setMessage(err.message))
                    }
                  >
                    <option value="kasir">Kasir</option>
                    <option value="owner">Owner</option>
                  </select>
                </td>
                <td>
                  <button
                    className="text-red-700"
                    onClick={() =>
                      void db.deleteStaffUser(user.user_id)
                        .then(load)
                        .catch((err) => setMessage(err.message))
                    }
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pagination page={page} total={users.length} onPage={setPage} />
      </div>
    </div>
  )
}
