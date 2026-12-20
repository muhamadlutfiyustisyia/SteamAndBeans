import { useEffect, useState } from 'react'
import { isIos, isStandaloneApp } from '../lib/pwa'

type PromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallApp() {
  const [promptEvent, setPromptEvent] = useState<PromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandaloneApp())

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as PromptEvent)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  return (
    <div className="card space-y-2">
      <p className="font-semibold">Pasang di HP</p>
      <p className="text-sm text-slate-600">Tambahkan shortcut agar kasir terbuka seperti aplikasi, tanpa bilah browser.</p>
      {promptEvent ? (
        <button
          className="btn btn-primary"
          onClick={() =>
            void promptEvent.prompt().then(() => promptEvent.userChoice).then((choice) => {
              if (choice.outcome === 'accepted') setInstalled(true)
              setPromptEvent(null)
            })
          }
        >
          Pasang aplikasi
        </button>
      ) : (
        <p className="text-sm text-slate-600">
          {isIos()
            ? 'Di iPhone: tekan Bagikan, lalu pilih Tambah ke Layar Utama.'
            : 'Di Android Chrome: buka menu titik tiga, lalu pilih Instal aplikasi atau Tambahkan ke layar utama.'}
        </p>
      )}
    </div>
  )
}
