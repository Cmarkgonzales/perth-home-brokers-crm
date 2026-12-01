import { deriveCommissionStatus } from '@/domain/commissions/commission-lifecycle'
import type { Commission } from '@/domain/commissions/commission.types'
import type { FinanceWorkspaceState } from '@/domain/finance/finance.types'

export function mergeCommissionWithFinance (
  commission: Commission,
  finance: FinanceWorkspaceState
): Commission {
  const position = finance.commissionPositions.find(
    (p) => p.commissionId === commission.id || p.dealId === commission.dealId
  )
  const status = deriveCommissionStatus(commission, position)
  return {
    ...commission,
    status,
    earnedAmount: position?.earnedAmount ?? commission.earnedAmount,
    receivedAmount:
      position?.receivedFromPartnerAmount ?? commission.receivedAmount,
    payableAmount:
      position?.payableToBrokerAmount ?? commission.payableAmount,
    paidToBrokerAmount:
      position?.paidToBrokerAmount ?? commission.paidToBrokerAmount,
  }
}

export function mergeAllCommissions (
  commissions: Commission[],
  finance: FinanceWorkspaceState
): Commission[] {
  return commissions.map((commission) =>
    mergeCommissionWithFinance(commission, finance)
  )
}