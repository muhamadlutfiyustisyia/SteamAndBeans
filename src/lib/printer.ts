import type { ShopSettings, Transaction } from '../types'
import { escPosBytes, receiptHtml } from './receipt'

const PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
]

let bluetoothDevice: BluetoothDevice | null = null
let printerCharacteristic: BluetoothRemoteGATTCharacteristic | null = null

export function bluetoothSupported() {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator
}

export async function connectBluetoothPrinter() {
  if (!bluetoothSupported()) {
    throw new Error('Browser ini belum mendukung Bluetooth. Pakai Chrome di tablet Android.')
  }
  const device = await navigator.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: PRINTER_SERVICES,
  })
  const server = await device.gatt?.connect()
  if (!server) throw new Error('Printer Bluetooth tidak bisa terhubung.')

  const services = await server.getPrimaryServices()
  for (const service of services) {
    const characteristics = await service.getCharacteristics()
    const writable = characteristics.find(
      (item) => item.properties.write || item.properties.writeWithoutResponse,
    )
    if (writable) {
      bluetoothDevice = device
      printerCharacteristic = writable
      return device.name || 'Printer Bluetooth'
    }
  }
  throw new Error('Printer terhubung, tetapi saluran cetak tidak ditemukan.')
}

export function connectedPrinterName() {
  return bluetoothDevice?.name || null
}

export async function printReceipt(
  tx: Transaction,
  settings: ShopSettings,
  openDrawer = tx.payment_method === 'Cash',
) {
  if (settings.printer_mode === 'bluetooth' && printerCharacteristic) {
    const bytes = escPosBytes(tx, settings, openDrawer)
    await writeBytes(printerCharacteristic, bytes)
    return
  }
  printHtml(receiptHtml(tx, settings))
}

function printHtml(html: string) {
  const popup = window.open('', 'struk', 'width=360,height=640')
  if (!popup) {
    window.print()
    return
  }
  popup.document.write(html)
  popup.document.close()
  popup.focus()
  let printed = false
  const printOnce = () => {
    if (printed) return
    printed = true
    popup.print()
  }
  popup.addEventListener('load', printOnce, { once: true })
  window.setTimeout(printOnce, 300)
}

async function writeBytes(characteristic: BluetoothRemoteGATTCharacteristic, bytes: Uint8Array) {
  const chunkSize = 80
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize)
    if (characteristic.properties.writeWithoutResponse) {
      await characteristic.writeValueWithoutResponse(chunk)
    } else {
      await characteristic.writeValue(chunk)
    }
  }
}
