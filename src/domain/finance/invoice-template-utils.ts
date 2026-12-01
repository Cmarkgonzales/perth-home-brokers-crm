import type { AgencyInvoice, InvoiceLineItem } from '@/domain/finance/finance.types'
import type { InvoiceTemplate } from '@/domain/finance/invoice-template.types'
import { GST_RATE } from '@/domain/finance/finance.constants'

export interface InvoiceAmounts {
  subtotalExGst: number
  gstAmount: number
  totalIncGst: number
}

export function calculateInvoiceAmounts (
  lineItems: InvoiceLineItem[],
  gstRate: number = GST_RATE
): InvoiceAmounts {
  const subtotalExGst = lineItems.reduce(
    (sum, line) => sum + line.quantity * line.unitPriceExGst,
    0
  )
  const roundedSubtotal = Math.round(subtotalExGst * 100) / 100
  const gstAmount = Math.round(roundedSubtotal * gstRate * 100) / 100
  const totalIncGst = Math.round((roundedSubtotal + gstAmount) * 100) / 100

  return {
    subtotalExGst: roundedSubtotal,
    gstAmount,
    totalIncGst,
  }
}

export function dueDateFromTemplate (
  template: InvoiceTemplate,
  issueDate: string
): string | undefined {
  if (template.defaultDueDays === undefined) return undefined
  const base = new Date(issueDate)
  if (Number.isNaN(base.getTime())) return undefined
  base.setDate(base.getDate() + template.defaultDueDays)
  return base.toISOString().slice(0, 10)
}

export function mergeInvoiceTemplates (
  catalog: InvoiceTemplate[],
  custom: InvoiceTemplate[]
): InvoiceTemplate[] {
  const customIds = new Set(custom.map((template) => template.id))
  const activeCatalog = catalog.filter(
    (template) => !template.archived && !customIds.has(template.id)
  )
  const activeCustom = custom.filter((template) => !template.archived)
  return [...activeCatalog, ...activeCustom]
}

/** Prototype preview of an agency invoice document from a template */
export function agencyInvoiceFromTemplate (
  template: InvoiceTemplate,
  issueDate: string,
  dealId = ''
): AgencyInvoice {
  const amounts = calculateInvoiceAmounts(template.lineItems)
  return {
    id: 'preview',
    dealId,
    issuer: 'agency',
    status: 'draft',
    lineItems: template.lineItems.map((line) => ({ ...line })),
    totalIncGst: amounts.totalIncGst,
    gstAmount: amounts.gstAmount,
    dueDate: dueDateFromTemplate(template, issueDate),
    paymentTermsNote: template.paymentTermsNote,
    notes: template.description,
    templateId: template.id,
    templateName: template.name,
  }
}