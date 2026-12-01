import type { InvoiceAmounts } from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { formatCurrency } from '@/lib/formatting'

interface InvoiceCalculationSummaryProps {
  amounts: InvoiceAmounts
  className?: string
}

export function InvoiceCalculationSummary ({
  amounts,
  className = '',
}: InvoiceCalculationSummaryProps) {
  return (
    <dl
      className={`grid gap-2 border-t border-border pt-3 text-sm sm:grid-cols-3 ${className}`}
    >
      <SummaryRow label="Subtotal ex GST" value={formatCurrency(amounts.subtotalExGst)} />
      <SummaryRow
        label={`GST (${GST_RATE * 100}%)`}
        value={formatCurrency(amounts.gstAmount)}
      />
      <SummaryRow
        label="Total inc GST"
        value={formatCurrency(amounts.totalIncGst)}
        emphasis
      />
    </dl>
  )
}

function SummaryRow ({
  label,
  value,
  emphasis,
}: {
  label: string
  value: string
  emphasis?: boolean
}) {
  return (
    <div>
      <dt className="text-xs text-text-tertiary">{label}</dt>
      <dd
        className={
          emphasis
            ? 'font-semibold tabular-nums text-text-primary'
            : 'tabular-nums text-text-primary'
        }
      >
        {value}
      </dd>
    </div>
  )
}