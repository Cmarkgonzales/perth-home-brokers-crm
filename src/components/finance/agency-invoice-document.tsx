import type { AgencyInvoice } from '@/domain/finance/finance.types'
import { calculateInvoiceAmounts } from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { formatCurrency, formatDate } from '@/lib/formatting'
import { InvoiceCalculationSummary } from '@/components/finance/invoice-calculation-summary'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface AgencyInvoiceDocumentProps {
  invoice: AgencyInvoice
  /** When true, hides line-item unit column details for narrow layouts */
  compact?: boolean
}

export function AgencyInvoiceDocument ({
  invoice,
  compact = false,
}: AgencyInvoiceDocumentProps) {
  const amounts = calculateInvoiceAmounts(invoice.lineItems, GST_RATE)
  const issueLabel = invoice.issuedAt
    ? formatDate(invoice.issuedAt)
    : invoice.status === 'draft'
      ? 'Set when issued'
      : '—'

  return (
    <div className="space-y-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <MetaItem label="Issue date" value={issueLabel} />
        <MetaItem
          label="Due date"
          value={invoice.dueDate ? formatDate(invoice.dueDate) : '—'}
        />
        <MetaItem
          label="Payment terms"
          value={invoice.paymentTermsNote ?? '—'}
          className="sm:col-span-2"
        />
        {invoice.notes ? (
          <MetaItem label="Notes" value={invoice.notes} className="sm:col-span-2" />
        ) : null}
      </dl>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-text-primary">
          Line items
        </h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              {!compact ? (
                <TableHead className="text-right">Unit ex GST</TableHead>
              ) : null}
              <TableHead className="text-right">Line ex GST</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.lineItems.map((line, index) => {
              const lineEx = line.quantity * line.unitPriceExGst
              return (
                <TableRow key={index}>
                  <TableCell>{line.description}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {line.quantity}
                  </TableCell>
                  {!compact ? (
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(line.unitPriceExGst)}
                    </TableCell>
                  ) : null}
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(lineEx)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        <InvoiceCalculationSummary amounts={amounts} className="mt-3" />
      </section>
    </div>
  )
}

function MetaItem ({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium text-text-tertiary">{label}</dt>
      <dd className="mt-0.5 text-text-primary">{value}</dd>
    </div>
  )
}