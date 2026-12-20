import { useState } from 'react'
import { useApp } from '../context/AppContext'
import * as db from '../lib/db'
import { InstallApp } from '../components/InstallApp'
import { bluetoothSupported, connectBluetoothPrinter, connectedPrinterName } from '../lib/printer'
import type { PrinterMode, ReceiptWidth } from '../types'

export function PengaturanPage() {
  const { data, refresh, supabaseMode, isOwner } = useApp()
  const [settings, setSettings] = useState(data.settings)
  const [message, setMessage] = useState('')

  async function save() {
    try {
      await db.saveSettings(settings)
      await refresh()
      setMessage('Pengaturan printer disimpan.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.')
    }
  }

  async function connectPrinter() {
    try {
      const name = await connectBluetoothPrinter()
      setSettings({ ...settings, printer_mode: 'bluetooth' })
      setMessage(`Printer terhubung: ${name}`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Gagal menghubungkan printer.')
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold">Pengaturan POS</h2>
      <InstallApp />
      <div className="card space-y-3">
        <label className="block text-sm">Nama usaha<input className="field mt-1" value={settings.shop_name} disabled={!isOwner} onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })} /></label>
        <label className="block text-sm">Lebar kertas struk
          <select className="field mt-1" value={settings.receipt_width} onChange={(e) => setSettings({ ...settings, receipt_width: e.target.value as ReceiptWidth })}>
            <option value="58">58 mm</option>
            <option value="80">80 mm</option>
          </select>
        </label>
        <label className="block text-sm">Mode printer
          <select className="field mt-1" value={settings.printer_mode} onChange={(e) => setSettings({ ...settings, printer_mode: e.target.value as PrinterMode })}>
            <option value="browser">Cetak lewat browser / driver tablet</option>
            <option value="bluetooth">Printer Bluetooth ESC/POS</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={settings.auto_print} onChange={(e) => setSettings({ ...settings, auto_print: e.target.checked })} />
          Cetak struk otomatis setelah bayar
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => void save()}>Simpan</button>
          <button className="btn btn-ghost" onClick={() => void connectPrinter()} disabled={!bluetoothSupported()}>
            Hubungkan printer Bluetooth
          </button>
        </div>
        <p className="text-sm text-slate-600">Printer aktif: {connectedPrinterName() || 'belum terhubung'}</p>
        {message ? <p className="text-sm">{message}</p> : null}
      </div>
      {isOwner ? (
        <div className="card space-y-2 text-sm text-slate-700">
          <p className="font-semibold">Koneksi database</p>
          <p>{supabaseMode ? 'Aplikasi memakai database Supabase hosted.' : 'Supabase belum diisi. Data sementara tersimpan di tablet ini, termasuk impor Excel.'}</p>
          <p>Project: fjzjtpufiujwzmkqgtis. Login memakai user yang dibuat di Authentication.</p>
          {!supabaseMode ? (
            <button className="btn btn-ghost" onClick={() => void db.resetLocalDemo().then(refresh)}>Muat ulang data Excel</button>
          ) : (
            <button className="btn btn-ghost" onClick={() => void db.importSeedIfEmpty().then(refresh)}>Impor data Excel jika database masih kosong</button>
          )}
        </div>
      ) : (
        <p className="text-sm text-slate-600">Kasir bisa mengatur printer dan kertas struk di tablet ini.</p>
      )}
    </div>
  )
}
