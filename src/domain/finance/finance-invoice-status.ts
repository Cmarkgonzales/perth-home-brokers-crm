import { deriveAgencyInvoiceStatus } from '@/domain/finance/finance-summary'
import type { Invoice, Payment, ThirdPartyInvoice } from '@/domain/finance/finance.types'

export function applyInvoiceStatuses (
  invoices: Invoice[],
  payments: Payment[],
  referenceDate: string
): Invoice[] {
  return invoices.map((invoice) => {
    if (invoice.issuer === 'agency' && invoice.status !== 'draft') {
      const status = deriveAgencyInvoiceStatus(invoice, payments, referenceDate)
      return { ...invoice, status }
    }
    if (invoice.issuer === 'third-party') {
      return refreshThirdPartyInvoiceStatus(invoice, payments)
    }
    return invoice
  })
}

function refreshThirdPartyInvoiceStatus (
  invoice: ThirdPartyInvoice,
  payments: Payment[]
): ThirdPartyInvoice {
  if (invoice.status === 'disputed') return invoice
  const paid = payments
    .filter(
      (p) =>
        p.invoiceId === invoice.id && p.verificationStatus === 'verified'
    )
    .reduce((sum, p) => sum + p.amount, 0)
  if (paid <= 0) {
    return { ...invoice, status: 'awaiting_payment' }
  }
  if (paid >= invoice.totalIncGst) {
    return { ...invoice, status: 'paid' }
  }
  return { ...invoice, status: 'partially_paid' }
}