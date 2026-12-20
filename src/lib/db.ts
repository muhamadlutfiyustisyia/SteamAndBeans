import type {
  AppData,
  Category,
  Employee,
  Expense,
  ExpenseCategory,
  ExpenseInput,
  Product,
  ShopSettings,
  StaffRole,
  StaffUser,
  Transaction,
  TransactionInput,
  TransactionItem,
} from '../types'
import { summarizeCategories, summarizeItems, withItems } from './cart'
import { uid, workStatus } from './format'
import { isSteamCategory } from './units'
import { buildSeedData } from './seedData'
import { supabase, supabaseEnabled } from './supabase'

const STORAGE_KEY = 'steam-and-beans-pos-v1'

function readLocal(): AppData {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    const seeded = buildSeedData()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
    return seeded
  }
  const data = JSON.parse(raw) as AppData
  return {
    ...data,
    transactions: (data.transactions ?? []).map((item) => withItems(item)),
  }
}

function writeLocal(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function nextReceipt(transactions: Transaction[], date: string) {
  const prefix = `SB-${date.replaceAll('-', '')}-`
  const count = transactions.filter((item) => item.receipt_no.startsWith(prefix)).length + 1
  return `${prefix}${String(count).padStart(4, '0')}`
}

function requireClient() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.')
  return supabase
}

export function usingSupabase() {
  return supabaseEnabled
}

export async function signIn(email: string, password: string) {
  const client = requireClient()
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signOut() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function currentSession() {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function currentStaff(): Promise<{ role: StaffRole; email: string | null }> {
  if (!supabaseEnabled) return { role: 'owner', email: null }
  const client = requireClient()
  const session = await currentSession()
  if (!session) throw new Error('Belum login.')
  const { data, error } = await client
    .from('staff')
    .select('role, email')
    .eq('user_id', session.user.id)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Akun ini belum terdaftar sebagai staff.')
  return { role: data.role as StaffRole, email: data.email }
}

async function manageUsers(body: Record<string, unknown>) {
  const client = requireClient()
  const { data, error } = await client.functions.invoke('manage-users', { body })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
  return data
}

export async function listStaffUsers(): Promise<StaffUser[]> {
  const data = await manageUsers({ action: 'list' })
  return (data.users ?? []) as StaffUser[]
}

export async function createStaffUser(email: string, password: string, role: StaffRole) {
  await manageUsers({ action: 'create', email, password, role })
}

export async function updateStaffRole(userId: string, role: StaffRole) {
  await manageUsers({ action: 'update-role', user_id: userId, role })
}

export async function deleteStaffUser(userId: string) {
  await manageUsers({ action: 'delete', user_id: userId })
}

export async function loadData(): Promise<AppData> {
  if (!supabaseEnabled) return readLocal()
  const client = requireClient()
  const [categories, products, employees, expenseCategories, transactions, transactionItems, expenses, settings] =
    await Promise.all([
      client.from('categories').select('*').order('name'),
      client.from('products').select('*').order('sort_order'),
      client.from('employees').select('*').order('name'),
      client.from('expense_categories').select('*').order('name'),
      client.from('transactions').select('*').order('transacted_on', { ascending: false }).order('created_at', { ascending: false }),
      client.from('transaction_items').select('*'),
      client.from('expenses').select('*').order('spent_on', { ascending: false }),
      client.from('shop_settings').select('*').eq('id', 1).maybeSingle(),
    ])

  const error =
    categories.error ||
    products.error ||
    employees.error ||
    expenseCategories.error ||
    transactions.error ||
    transactionItems.error ||
    expenses.error ||
    settings.error
  if (error) throw error

  const itemsByTx = new Map<string, TransactionItem[]>()
  for (const item of (transactionItems.data ?? []) as TransactionItem[]) {
    const list = itemsByTx.get(item.transaction_id) ?? []
    list.push(item)
    itemsByTx.set(item.transaction_id, list)
  }

  return {
    categories: (categories.data ?? []) as Category[],
    products: (products.data ?? []) as Product[],
    employees: ((employees.data ?? []) as Employee[]).map((item) => ({
      ...item,
      commission_rate: Number(item.commission_rate),
      bonus_rate: Number(item.bonus_rate),
    })),
    expenseCategories: ((expenseCategories.data ?? []) as ExpenseCategory[]).map((item) => ({
      ...item,
      unit: item.unit ?? 'steam',
    })),
    transactions: ((transactions.data ?? []) as Transaction[]).map((item) => withItems(item, itemsByTx.get(item.id))),
    expenses: ((expenses.data ?? []) as Expense[]).map((item) => ({
      ...item,
      unit: item.unit ?? 'steam',
    })),
    settings: {
      shop_name: settings.data?.shop_name ?? 'Steam And Beans',
      receipt_width: settings.data?.receipt_width ?? '58',
      printer_mode: settings.data?.printer_mode ?? 'browser',
      auto_print: settings.data?.auto_print ?? true,
    },
  }
}

export async function importSeedIfEmpty() {
  const data = await loadData()
  if (data.products.length > 0 || data.transactions.length > 0) return data
  const seeded = buildSeedData()
  if (!supabaseEnabled) {
    writeLocal(seeded)
    return seeded
  }
  const client = requireClient()
  await client.from('categories').insert(seeded.categories)
  await client.from('products').insert(seeded.products)
  await client.from('employees').insert(seeded.employees)
  await client.from('expense_categories').insert(seeded.expenseCategories)
  await client.from('transactions').insert(seeded.transactions.map(({ items, ...row }) => row))
  const seedItems = seeded.transactions.flatMap((tx) => tx.items ?? [])
  if (seedItems.length) await client.from('transaction_items').insert(seedItems)
  await client.from('expenses').insert(seeded.expenses)
  await client.from('shop_settings').upsert({ id: 1, ...seeded.settings })
  return loadData()
}

export async function saveCategory(name: string, id?: string) {
  if (!supabaseEnabled) {
    const data = readLocal()
    if (id) data.categories = data.categories.map((item) => (item.id === id ? { ...item, name } : item))
    else data.categories.push({ id: uid(), name })
    writeLocal(data)
    return
  }
  const client = requireClient()
  const { error } = id
    ? await client.from('categories').update({ name }).eq('id', id)
    : await client.from('categories').insert({ name })
  if (error) throw error
}

export async function deleteCategory(id: string) {
  if (!supabaseEnabled) {
    const data = readLocal()
    if (data.products.some((item) => item.category_id === id)) {
      throw new Error('Kategori masih dipakai produk.')
    }
    data.categories = data.categories.filter((item) => item.id !== id)
    writeLocal(data)
    return
  }
  const { error } = await requireClient().from('categories').delete().eq('id', id)
  if (error) throw error
}

export async function saveProduct(input: Omit<Product, 'id'> & { id?: string }) {
  if (!supabaseEnabled) {
    const data = readLocal()
    if (input.id) {
      data.products = data.products.map((item) => (item.id === input.id ? { ...item, ...input, id: item.id } : item))
    } else {
      data.products.push({ ...input, id: uid() })
    }
    writeLocal(data)
    return
  }
  const payload = {
    category_id: input.category_id,
    name: input.name,
    price: input.price,
    is_active: input.is_active,
    sort_order: input.sort_order,
  }
  const { error } = input.id
    ? await requireClient().from('products').update(payload).eq('id', input.id)
    : await requireClient().from('products').insert(payload)
  if (error) throw error
}

export async function saveEmployee(input: Omit<Employee, 'id'> & { id?: string }) {
  if (!supabaseEnabled) {
    const data = readLocal()
    if (input.id) {
      data.employees = data.employees.map((item) =>
        item.id === input.id ? { ...item, ...input, id: item.id } : item,
      )
    } else {
      const employee = { ...input, id: uid() }
      data.employees.push(employee)
      data.expenseCategories.push({
        id: uid(),
        name: `Uang Harian ${employee.name}`,
        kind: 'uang_harian',
        employee_id: employee.id,
        unit: 'steam',
      })
    }
    writeLocal(data)
    return
  }
  const payload = {
    name: input.name,
    daily_allowance: input.daily_allowance,
    commission_rate: input.commission_rate,
    bonus_rate: input.bonus_rate,
    bonus_base: input.bonus_base,
    is_active: input.is_active,
  }
  if (input.id) {
    const { error } = await requireClient().from('employees').update(payload).eq('id', input.id)
    if (error) throw error
    return
  }
  const { data, error } = await requireClient().from('employees').insert(payload).select('*').single()
  if (error) throw error
  await requireClient().from('expense_categories').insert({
    name: `Uang Harian ${data.name}`,
    kind: 'uang_harian',
    unit: 'steam',
    employee_id: data.id,
  })
}

export async function saveExpenseCategory(input: Omit<ExpenseCategory, 'id'> & { id?: string }) {
  if (!supabaseEnabled) {
    const data = readLocal()
    if (input.id) {
      data.expenseCategories = data.expenseCategories.map((item) =>
        item.id === input.id ? { ...item, ...input, id: item.id } : item,
      )
    } else {
      data.expenseCategories.push({ ...input, id: uid() })
    }
    writeLocal(data)
    return
  }
  const payload = { name: input.name, kind: input.kind, employee_id: input.employee_id }
  const { error } = input.id
    ? await requireClient().from('expense_categories').update(payload).eq('id', input.id)
    : await requireClient().from('expense_categories').insert(payload)
  if (error) throw error
}

function buildLines(input: TransactionInput, current: AppData) {
  const requested = input.items?.length ? input.items : [{ product_id: input.product_id, qty: 1 }]
  if (!requested.length) throw new Error('Pilih minimal satu menu.')
  const lines = requested.map((line) => {
    const product = current.products.find((item) => item.id === line.product_id)
    if (!product) throw new Error('Produk tidak ditemukan.')
    const category = current.categories.find((item) => item.id === product.category_id)
    const qty = Math.max(1, Math.floor(line.qty || 1))
    return {
      product,
      categoryName: category?.name ?? '',
      qty,
      unit_price: product.price,
      amount: product.price * qty,
    }
  })
  const steamLines = lines.filter((line) => isSteamCategory(line.categoryName))
  if (steamLines.length > 1 || steamLines.some((line) => line.qty !== 1)) {
    throw new Error('Steam mobil atau motor hanya bisa 1 layanan per transaksi.')
  }
  return lines
}

export async function createTransaction(input: TransactionInput, current: AppData) {
  const lines = buildLines(input, current)
  const hasSteam = lines.some((line) => isSteamCategory(line.categoryName))
  const worker1 = hasSteam ? current.employees.find((item) => item.id === input.worker1_id) ?? null : null
  const worker2 = hasSteam ? current.employees.find((item) => item.id === input.worker2_id) ?? null : null
  const txId = uid()
  const items: TransactionItem[] = lines.map((line) => ({
    id: uid(),
    transaction_id: txId,
    product_id: line.product.id,
    product_name: line.product.name,
    category_name: line.categoryName,
    qty: line.qty,
    unit_price: line.unit_price,
    amount: line.amount,
  }))
  const row: Transaction = {
    id: txId,
    receipt_no: nextReceipt(current.transactions, input.transacted_on),
    transacted_on: input.transacted_on,
    plate: input.plate.trim(),
    product_id: items[0]?.product_id ?? null,
    product_name: summarizeItems(items),
    category_name: summarizeCategories(items),
    amount: items.reduce((sum, item) => sum + item.amount, 0),
    payment_method: input.payment_method,
    worker1_id: worker1?.id ?? null,
    worker2_id: worker2?.id ?? null,
    worker1_name: worker1?.name ?? null,
    worker2_name: worker2?.name ?? null,
    work_status: workStatus(worker1?.name, worker2?.name),
    notes: input.notes.trim() || 'Lunas',
    created_at: new Date().toISOString(),
    items,
  }
  if (!supabaseEnabled) {
    const data = readLocal()
    data.transactions.unshift(row)
    writeLocal(data)
    return row
  }
  const client = requireClient()
  const { items: _items, ...header } = row
  const { data, error } = await client.from('transactions').insert(header).select('*').single()
  if (error) throw error
  const inserted = await client.from('transaction_items').insert(items)
  if (inserted.error) {
    await client.from('transactions').delete().eq('id', txId)
    throw inserted.error
  }
  return withItems(data as Transaction, items)
}

export async function updateTransaction(id: string, input: TransactionInput, current: AppData) {
  const existing = current.transactions.find((item) => item.id === id)
  if (!existing) throw new Error('Transaksi tidak ditemukan.')
  const product = current.products.find((item) => item.id === input.product_id)
  if (!product) throw new Error('Produk tidak ditemukan.')
  const category = current.categories.find((item) => item.id === product.category_id)
  const worker1 = current.employees.find((item) => item.id === input.worker1_id) ?? null
  const worker2 = current.employees.find((item) => item.id === input.worker2_id) ?? null
  const existingItems = existing.items ?? []
  const keepMultiItems = existingItems.length > 1 && !input.items?.length
  const lines = keepMultiItems
    ? existingItems.map((item) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        category_name: item.category_name,
        qty: item.qty,
        unit_price: item.unit_price,
        amount: item.amount,
      }))
    : [
        {
          product_id: product.id,
          product_name: product.name,
          category_name: category?.name ?? '',
          qty: 1,
          unit_price: product.price,
          amount: product.price,
        },
      ]
  const patch = {
    transacted_on: input.transacted_on,
    plate: input.plate.trim(),
    product_id: lines[0]?.product_id ?? product.id,
    product_name: summarizeItems(lines),
    category_name: summarizeCategories(lines),
    amount: lines.reduce((sum, item) => sum + item.amount, 0),
    payment_method: input.payment_method,
    worker1_id: worker1?.id ?? null,
    worker2_id: worker2?.id ?? null,
    worker1_name: worker1?.name ?? null,
    worker2_name: worker2?.name ?? null,
    work_status: workStatus(worker1?.name, worker2?.name),
    notes: input.notes.trim(),
  }
  const nextItems: TransactionItem[] = lines.map((item, index) => ({
    id: existingItems[index]?.id ?? uid(),
    transaction_id: id,
    product_id: item.product_id,
    product_name: item.product_name,
    category_name: item.category_name,
    qty: item.qty,
    unit_price: item.unit_price,
    amount: item.amount,
  }))
  if (!supabaseEnabled) {
    const data = readLocal()
    data.transactions = data.transactions.map((item) => (item.id === id ? { ...item, ...patch, items: nextItems } : item))
    writeLocal(data)
    return
  }
  const client = requireClient()
  const { error } = await client.from('transactions').update(patch).eq('id', id)
  if (error) throw error
  if (!keepMultiItems) {
    await client.from('transaction_items').delete().eq('transaction_id', id)
    const inserted = await client.from('transaction_items').insert(nextItems)
    if (inserted.error) throw inserted.error
  }
}

export async function deleteTransaction(id: string) {
  if (!supabaseEnabled) {
    const data = readLocal()
    data.transactions = data.transactions.filter((item) => item.id !== id)
    writeLocal(data)
    return
  }
  const { error } = await requireClient().from('transactions').delete().eq('id', id)
  if (error) throw error
}

export async function createExpense(input: ExpenseInput, current: AppData) {
  const category = current.expenseCategories.find((item) => item.id === input.expense_category_id)
  if (!category) throw new Error('Kategori pengeluaran tidak ditemukan.')
  const row: Expense = {
    id: uid(),
    spent_on: input.spent_on,
    expense_category_id: category.id,
    category_name: category.name,
    kind: category.kind,
    employee_id: category.employee_id,
    description: input.description.trim(),
    amount: input.amount,
    payment_method: input.payment_method,
    notes: input.notes.trim(),
    unit: category.unit ?? 'steam',
    created_at: new Date().toISOString(),
  }
  if (!supabaseEnabled) {
    const data = readLocal()
    data.expenses.unshift(row)
    writeLocal(data)
    return row
  }
  const { error } = await requireClient().from('expenses').insert(row)
  if (error) throw error
  return row
}

export async function deleteExpense(id: string) {
  if (!supabaseEnabled) {
    const data = readLocal()
    data.expenses = data.expenses.filter((item) => item.id !== id)
    writeLocal(data)
    return
  }
  const { error } = await requireClient().from('expenses').delete().eq('id', id)
  if (error) throw error
}

export async function saveSettings(settings: ShopSettings) {
  if (!supabaseEnabled) {
    const data = readLocal()
    data.settings = settings
    writeLocal(data)
    return
  }
  const { error } = await requireClient().from('shop_settings').update(settings).eq('id', 1)
  if (error) throw error
}

export async function resetLocalDemo() {
  const seeded = buildSeedData()
  writeLocal(seeded)
  return seeded
}