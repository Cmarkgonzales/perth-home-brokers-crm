import type { Invoice } from '@/domain/finance/finance.types'
import {
  AGENCY_INVOICE_STATUS_CLASS,
  AGENCY_INVOICE_STATUS_LABEL,
  THIRD_PARTY_INVOICE_STATUS_CLASS,
  THIRD_PARTY_INVOICE_STATUS_LABEL,
} from '@/domain/finance/finance.constants'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export function InvoiceStatusBadge ({ invoice }: { invoice: Invoice }) {
  const isAgency = invoice.issuer === 'agency'
  const label = isAgency
    ? AGENCY_INVOICE_STATUS_LABEL[invoice.status]
    : THIRD_PARTY_INVOICE_STATUS_LABEL[invoice.status]
  const statusClass = isAgency
    ? AGENCY_INVOICE_STATUS_CLASS[invoice.status]
    : THIRD_PARTY_INVOICE_STATUS_CLASS[invoice.status]

  return (
    <Badge variant="secondary" className={cn('font-normal', statusClass)}>
      {label}
    </Badge>
  )
}