import type { FinancialHealth } from '@/domain/finance/finance.types'
import { FINANCIAL_HEALTH_LABEL } from '@/domain/finance/finance.constants'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const HEALTH_CLASS: Record<FinancialHealth, string> = {
  healthy: 'bg-success/10 text-success',
  attention: 'bg-warning/10 text-warning',
  overdue: 'bg-danger/10 text-danger',
  disputed: 'bg-danger/10 text-danger',
  complete: 'bg-info/10 text-info',
}

interface FinancialHealthBadgeProps {
  health: FinancialHealth
  className?: string
}

export function FinancialHealthBadge ({
  health,
  className,
}: FinancialHealthBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={cn('font-normal', HEALTH_CLASS[health], className)}
    >
      {FINANCIAL_HEALTH_LABEL[health]}
    </Badge>
  )
}