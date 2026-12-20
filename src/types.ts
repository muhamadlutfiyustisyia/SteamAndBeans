export type PaymentMethod = 'Cash' | 'QRIS'
export type WorkStatus = 'Sendiri' | 'Berdua' | 'Belum Diisi'
export type ExpenseKind = 'uang_harian' | 'operasional' | 'lain'
export type BonusBase = 'none' | 'mobil' | 'all'
export type PrinterMode = 'browser' | 'bluetooth'
export type ReceiptWidth = '58' | '80'
export type StaffRole = 'owner' | 'kasir'
export type BusinessUnit = 'steam' | 'cafe'

export type StaffUser = {
  user_id: string
  email: string | null
  role: StaffRole
  created_at: string
}

export type Category = {
  id: string
  name: string
}

export type Product = {
  id: string
  category_id: string
  name: string
  price: number
  is_active: boolean
  sort_order: number
}

export type Employee = {
  id: string
  name: string
  daily_allowance: number
  commission_rate: number
  bonus_rate: number
  bonus_base: BonusBase
  is_active: boolean
}

export type ExpenseCategory = {
  id: string
  name: string
  kind: ExpenseKind
  employee_id: string | null
  unit: BusinessUnit
}

export type TransactionItem = {
  id: string
  transaction_id: string
  product_id: string | null
  product_name: string
  category_name: string
  qty: number
  unit_price: number
  amount: number
}

export type Transaction = {
  id: string
  receipt_no: string
  transacted_on: string
  plate: string
  product_id: string | null
  product_name: string
  category_name: string
  amount: number
  payment_method: PaymentMethod
  worker1_id: string | null
  worker2_id: string | null
  worker1_name: string | null
  worker2_name: string | null
  work_status: WorkStatus
  notes: string
  created_at: string
  items?: TransactionItem[]
}

export type Expense = {
  id: string
  spent_on: string
  expense_category_id: string | null
  category_name: string
  kind: ExpenseKind
  employee_id: string | null
  description: string
  amount: number
  payment_method: PaymentMethod
  notes: string
  unit: BusinessUnit
  created_at: string
}

export type ShopSettings = {
  shop_name: string
  receipt_width: ReceiptWidth
  printer_mode: PrinterMode
  auto_print: boolean
}

export type AppData = {
  categories: Category[]
  products: Product[]
  employees: Employee[]
  expenseCategories: ExpenseCategory[]
  transactions: Transaction[]
  expenses: Expense[]
  settings: ShopSettings
}

export type TransactionLineInput = {
  product_id: string
  qty: number
}

export type TransactionInput = {
  transacted_on: string
  plate: string
  product_id: string
  items?: TransactionLineInput[]
  payment_method: PaymentMethod
  worker1_id: string | null
  worker2_id: string | null
  notes: string
}

export type ExpenseInput = {
  spent_on: string
  expense_category_id: string
  description: string
  amount: number
  payment_method: PaymentMethod
  notes: string
}
