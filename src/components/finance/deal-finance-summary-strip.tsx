import type { DealFinancialSummary } from '@/domain/finance/finance.types'
import { formatCurrency } from '@/lib/formatting'
import { FinancialHealthBadge } from '@/components/finance/financial-health-badge'
import { cn } from '@/lib/utils'

interface DealFinanceSummaryStripProps {
  summary: DealFinancialSummary
  compact?: boolean
}

function Metric ({
  label,
  value,
  warning,
  compact,
}: {
  label: string
  value: string
  warning?: boolean
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-surface',
        compact ? 'px-3 py-2.5' : 'px-4 py-3'
      )}
    >
      <p className="text-xs font-medium tracking-wide text-text-tertiary uppercase">
        {label}
      </p>
      <p
        className={cn(
          'mt-1 font-semibold tabular-nums text-text-primary',
          compact ? 'text-lg' : 'text-xl',
          warning && 'text-danger'
        )}
      >
        {value}
      </p>
    </div>
  )
}

export function DealFinanceSummaryStrip ({
  summary,
  compact = false,
}: DealFinanceSummaryStripProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          className={cn(
            'font-semibold text-text-primary',
            compact && 'text-sm'
          )}
        >
          Financial summary
        </p>
        <FinancialHealthBadge health={summary.health} />
      </div>
      <div
        className={cn(
          'grid gap-2',
          compact
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
        )}
      >
        <Metric
          label="Package value"
          value={formatCurrency(summary.packageValue)}
          compact={compact}
        />
        <Metric
          label="Agency revenue"
          value={formatCurrency(summary.agencyRevenue)}
          compact={compact}
        />
        <Metric
          label="Agency received"
          value={formatCurrency(summary.agencyReceived)}
          compact={compact}
        />
        <Metric
          label="Agency outstanding"
          value={formatCurrency(summary.agencyOutstanding)}
          warning={summary.agencyOutstanding > 0}
          compact={compact}
        />
        <Metric
          label="Third-party outstanding"
          value={formatCurrency(summary.thirdPartyOutstanding)}
          compact={compact}
        />
      </div>
    </div>
  )
}