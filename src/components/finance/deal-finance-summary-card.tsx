'use client'

import Link from 'next/link'
import type { Commission } from '@/domain/commissions/commission.types'
import type { Deal } from '@/domain/deals/deal.types'
import { mergeCommissionWithFinance } from '@/domain/commissions/merge-commission-finance'
import { filterFinanceByDeal, getDealFinanceSummary } from '@/domain/finance/finance-deal'
import { useFinanceStore } from '@/components/finance/use-finance-store'
import { getMergedDealPackageConfig } from '@/components/packages/use-package-workspace'
import { FinancialHealthBadge } from '@/components/finance/financial-health-badge'
import { CommissionStatusBadge } from '@/components/commissions/commission-status-badge'
import { formatCurrency } from '@/lib/formatting'
import { ButtonLink } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface DealFinanceSummaryCardProps {
  deal: Deal
  commission?: Commission
}

export function DealFinanceSummaryCard ({
  deal,
  commission,
}: DealFinanceSummaryCardProps) {
  const { state } = useFinanceStore()
  const packageConfig = getMergedDealPackageConfig(deal.id)
  const summary = getDealFinanceSummary(deal, state, packageConfig)
  const { milestones } = filterFinanceByDeal(deal.id, state)

  const nextMilestone = [...milestones]
    .filter((m) => m.status !== 'paid' && m.status !== 'waived')
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))[0]

  const mergedCommission = commission
    ? mergeCommissionWithFinance(commission, state)
    : undefined

  if (summary.agencyRevenue === 0 && milestones.length === 0) {
    return (
      <Card className="border-border shadow-none">
        <CardHeader>
          <CardTitle className="text-base font-semibold">Finance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-text-secondary">
          <p>
            No financial profile yet. Configure the package and agree agency
            fees to track invoices and payments.
          </p>
          <ButtonLink href="/packages/builder" variant="secondary" size="sm">
            Open package builder
          </ButtonLink>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border shadow-none">
      <CardHeader>
        <CardTitle className="text-base font-semibold">Finance</CardTitle>
        <CardAction>
          <ButtonLink
            href={`/deals/${deal.id}/finance`}
            variant="ghost"
            size="sm"
            className="text-text-secondary"
          >
            Open
          </ButtonLink>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3">
        <FinancialHealthBadge health={summary.health} />
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-text-secondary">Package value</dt>
            <dd className="font-medium tabular-nums text-text-primary">
              {formatCurrency(summary.packageValue)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-text-secondary">Agency outstanding</dt>
            <dd className="font-medium tabular-nums text-text-primary">
              {formatCurrency(summary.agencyOutstanding)}
            </dd>
          </div>
          {nextMilestone ? (
            <div className="flex items-start justify-between gap-3">
              <dt className="text-text-secondary">Next milestone</dt>
              <dd className="text-right text-text-primary">
                {nextMilestone.name}
                {nextMilestone.dueDate ? (
                  <span className="block text-xs text-text-tertiary">
                    Due {nextMilestone.dueDate}
                  </span>
                ) : null}
              </dd>
            </div>
          ) : null}
          {mergedCommission ? (
            <div className="flex items-center justify-between gap-3 border-t border-border pt-2">
              <dt className="text-text-secondary">
                <Link
                  href={`/commissions?deal=${deal.id}`}
                  className="hover:text-text-primary"
                >
                  Broker commission
                </Link>
              </dt>
              <dd className="flex items-center gap-2">
                <span className="font-medium tabular-nums text-text-primary">
                  {formatCurrency(mergedCommission.grossCommission)}
                </span>
                <CommissionStatusBadge status={mergedCommission.status} />
              </dd>
            </div>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  )
}