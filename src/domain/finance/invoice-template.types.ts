import type { InvoiceLineItem } from '@/domain/finance/finance.types'

export type InvoiceTemplateOrigin = 'catalog' | 'custom'

export interface InvoiceTemplate {
  id: string
  name: string
  origin: InvoiceTemplateOrigin
  description?: string
  lineItems: InvoiceLineItem[]
  /** Days after issue until due */
  defaultDueDays?: number
  paymentTermsNote?: string
  archived?: boolean
}