import type { DealPackageConfig } from '@/domain/packages/package.types'
import type { Deal } from '@/domain/deals/deal.types'
import { buildDealFinancialSummary } from '@/domain/finance/finance-summary'
import type { FinanceWorkspaceState } from '@/domain/finance/finance.types'
import { DEMO_TODAY } from '@/lib/constants'

export function resolvePackageValueForDeal (
  deal: Deal,
  packageConfig?: DealPackageConfig
): number {
  if (packageConfig?.total) return packageConfig.total
  return deal.value
}

export function getDealFinanceSummary (
  deal: Deal,
  finance: FinanceWorkspaceState,
  packageConfig?: DealPackageConfig
) {
  return buildDealFinancialSummary({
    dealId: deal.id,
    packageValue: resolvePackageValueForDeal(deal, packageConfig),
    obligations: finance.obligations,
    invoices: finance.invoices,
    payments: finance.payments,
    milestones: finance.milestones,
    referenceDate: DEMO_TODAY,
  })
}

export function filterFinanceByDeal (
  dealId: string,
  finance: FinanceWorkspaceState
) {
  return {
    obligations: finance.obligations.filter((o) => o.dealId === dealId),
    invoices: finance.invoices.filter((i) => i.dealId === dealId),
    payments: finance.payments.filter((p) => p.dealId === dealId),
    milestones: finance.milestones.filter((m) => m.dealId === dealId),
    variations: finance.variations.filter((v) => v.dealId === dealId),
    events: finance.events.filter((e) => e.dealId === dealId),
    commissionPosition: finance.commissionPositions.find(
      (p) => p.dealId === dealId
    ),
  }
}