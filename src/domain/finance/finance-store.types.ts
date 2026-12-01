import type { FinanceWorkspaceState } from '@/domain/finance/finance.types'

export const EMPTY_FINANCE_WORKSPACE: FinanceWorkspaceState = {
  obligations: [],
  invoices: [],
  payments: [],
  milestones: [],
  variations: [],
  commissionPositions: [],
  events: [],
  invoiceTemplates: [],
  nextAgencyInvoiceSeq: 1,
}