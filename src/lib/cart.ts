import type { Category, Product, Transaction, TransactionItem } from '../types'
import { isSteamCategory } from './units'

export type CartLine = {
  productId: string
  qty: number
}

export function categoryName(categories: Category[], product?: Product | null) {
  return categories.find((item) => item.id === product?.category_id)?.name ?? ''
}

export function isSteamProduct(categories: Category[], product?: Product | null) {
  return isSteamCategory(categoryName(categories, product))
}

export function cartItems(cart: CartLine[], products: Product[]) {
  return cart
    .map((line) => {
      const product = products.find((item) => item.id === line.productId)
      return product ? { ...line, product } : null
    })
    .filter((item): item is CartLine & { product: Product } => Boolean(item))
}

export function cartTotal(cart: CartLine[], products: Product[]) {
  return cartItems(cart, products).reduce((sum, line) => sum + line.product.price * line.qty, 0)
}

export function unitAmount(tx: Transaction, unit: 'steam' | 'cafe') {
  return fallbackItems(tx)
    .filter((item) => (unit === 'steam' ? isSteamCategory(item.category_name) : !isSteamCategory(item.category_name)))
    .reduce((sum, item) => sum + item.amount, 0)
}

export function hasSteamItems(tx: Transaction) {
  return fallbackItems(tx).some((item) => isSteamCategory(item.category_name))
}

export function steamCategoryName(tx: Transaction) {
  return fallbackItems(tx).find((item) => isSteamCategory(item.category_name))?.category_name ?? ''
}

export function summarizeItems(items: Pick<TransactionItem, 'product_name' | 'qty'>[]) {
  return items.map((item) => (item.qty > 1 ? `${item.product_name} x${item.qty}` : item.product_name)).join(', ')
}

export function summarizeCategories(items: Pick<TransactionItem, 'category_name'>[]) {
  return [...new Set(items.map((item) => item.category_name).filter(Boolean))].join(', ')
}

export function fallbackItems(tx: Transaction): TransactionItem[] {
  if (tx.items?.length) return tx.items
  return [
    {
      id: tx.id,
      transaction_id: tx.id,
      product_id: tx.product_id,
      product_name: tx.product_name,
      category_name: tx.category_name,
      qty: 1,
      unit_price: tx.amount,
      amount: tx.amount,
    },
  ]
}

export function withItems(tx: Transaction, items?: TransactionItem[]): Transaction {
  const nextItems = items?.length ? items : fallbackItems(tx)
  return {
    ...tx,
    items: nextItems,
    product_name: summarizeItems(nextItems) || tx.product_name,
    category_name: summarizeCategories(nextItems) || tx.category_name,
    amount: nextItems.reduce((sum, item) => sum + item.amount, 0) || tx.amount,
  }
}
