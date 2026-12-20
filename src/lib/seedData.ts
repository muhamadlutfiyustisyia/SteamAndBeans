import seed from '../data/seed.json'
import type { AppData, Expense, Transaction } from '../types'
import { uid, workStatus } from './format'

type SeedFile = typeof seed

export function buildSeedData(): AppData {
  const data = seed as SeedFile
  const categories = data.categories.map((item) => ({ id: uid(), name: item.name }))
  const categoryId = Object.fromEntries(categories.map((item) => [item.name, item.id]))
  const products = data.products.map((item) => ({
    id: uid(),
    category_id: categoryId[item.category],
    name: item.name,
    price: item.price,
    is_active: true,
    sort_order: item.sort_order,
  }))
  const productByName = Object.fromEntries(products.map((item) => [item.name, item]))
  const employees = data.employees.map((item) => ({
    id: uid(),
    name: item.name,
    daily_allowance: item.daily_allowance,
    commission_rate: item.commission_rate,
    bonus_rate: item.bonus_rate,
    bonus_base: item.bonus_base as AppData['employees'][number]['bonus_base'],
    is_active: true,
  }))
  const employeeByName = Object.fromEntries(employees.map((item) => [item.name, item]))
  const expenseCategories = data.expense_categories.map((item) => ({
    id: uid(),
    name: item.name,
    kind: item.kind as AppData['expenseCategories'][number]['kind'],
    employee_id: item.employee_name ? employeeByName[item.employee_name].id : null,
    unit: 'steam' as const,
  }))
  const expenseCategoryByName = Object.fromEntries(expenseCategories.map((item) => [item.name, item]))

  const transactions: Transaction[] = data.transactions.map((item) => {
    const product = productByName[item.service]
    const worker1 = item.worker1 ? employeeByName[item.worker1] : null
    const worker2 = item.worker2 ? employeeByName[item.worker2] : null
    return {
      id: uid(),
      receipt_no: `SB-${item.date.replaceAll('-', '')}-${String(item.no).padStart(4, '0')}`,
      transacted_on: item.date,
      plate: item.plate,
      product_id: product.id,
      product_name: product.name,
      category_name: item.category,
      amount: item.amount,
      payment_method: item.payment as Transaction['payment_method'],
      worker1_id: worker1?.id ?? null,
      worker2_id: worker2?.id ?? null,
      worker1_name: worker1?.name ?? null,
      worker2_name: worker2?.name ?? null,
      work_status: workStatus(worker1?.name, worker2?.name),
      notes: item.notes,
      created_at: `${item.date}T08:00:00.000Z`,
      items: [
        {
          id: uid(),
          transaction_id: '',
          product_id: product.id,
          product_name: product.name,
          category_name: item.category,
          qty: 1,
          unit_price: item.amount,
          amount: item.amount,
        },
      ],
    }
  })
  for (const tx of transactions) {
    tx.items = (tx.items ?? []).map((line) => ({ ...line, transaction_id: tx.id }))
  }

  const expenses: Expense[] = data.expenses.map((item) => {
    const category = expenseCategoryByName[item.category]
    return {
      id: uid(),
      spent_on: item.date,
      expense_category_id: category.id,
      category_name: category.name,
      kind: category.kind,
      employee_id: category.employee_id,
      description: item.description,
      amount: item.amount,
      payment_method: item.payment as Expense['payment_method'],
      notes: item.notes,
      unit: 'steam' as const,
      created_at: `${item.date}T18:00:00.000Z`,
    }
  })

  return {
    categories,
    products,
    employees,
    expenseCategories,
    transactions,
    expenses,
    settings: {
      shop_name: data.shop_name,
      receipt_width: '58',
      printer_mode: 'browser',
      auto_print: true,
    },
  }
}

export function emptyData(): AppData {
  return {
    categories: [],
    products: [],
    employees: [],
    expenseCategories: [],
    transactions: [],
    expenses: [],
    settings: {
      shop_name: 'Steam And Beans',
      receipt_width: '58',
      printer_mode: 'browser',
      auto_print: true,
    },
  }
}
