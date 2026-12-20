import type { Employee, Expense, Transaction } from '../types'
import { fallbackItems, unitAmount } from './cart'

export type PayrollRow = {
  employee: Employee
  daysWorked: number
  dailyTotal: number
  omzetShare: number
  commission: number
  bonus: number
  gajiPokok: number
}

export function omzetShare(tx: Transaction, employeeName: string) {
  const names = [tx.worker1_name, tx.worker2_name].filter(Boolean)
  if (!names.includes(employeeName)) return 0
  const steamAmount = unitAmount(tx, 'steam')
  if (tx.work_status === 'Berdua') return steamAmount / 2
  return steamAmount
}

export function buildPayroll(
  employees: Employee[],
  transactions: Transaction[],
  expenses: Expense[],
): PayrollRow[] {
  const mobilOmzet = transactions.reduce(
    (sum, tx) =>
      sum +
      fallbackItems(tx)
        .filter((item) => item.category_name === 'Mobil')
        .reduce((itemSum, item) => itemSum + item.amount, 0),
    0,
  )
  const allOmzet = transactions.reduce((sum, tx) => sum + unitAmount(tx, 'steam'), 0)

  return employees.map((employee) => {
    const dailyRows = expenses.filter(
      (item) => item.kind === 'uang_harian' && item.employee_id === employee.id,
    )
    const omzet = transactions.reduce((sum, tx) => sum + omzetShare(tx, employee.name), 0)
    const commission = omzet * employee.commission_rate
    const bonusBase =
      employee.bonus_base === 'mobil' ? mobilOmzet : employee.bonus_base === 'all' ? allOmzet : 0
    const bonus = bonusBase * employee.bonus_rate
    return {
      employee,
      daysWorked: dailyRows.length,
      dailyTotal: dailyRows.reduce((sum, item) => sum + item.amount, 0),
      omzetShare: omzet,
      commission,
      bonus,
      gajiPokok: commission + bonus,
    }
  })
}
