import type { Commission, CommissionStatus } from '@/domain/commissions/commission.types'
import type { CommissionPosition } from '@/domain/finance/finance.types'

export interface CommissionLifecycleAmounts {
  earnedAmount?: number
  receivedAmount?: number
  payableAmount?: number
  paidToBrokerAmount?: number
}

export function resolveCommissionAmounts (
  commission: Commission & CommissionLifecycleAmounts,
  position?: CommissionPosition
): {
  expected: number
  earned: number
  received: number
  payable: number
  paidToBroker: number
} {
  const expected = commission.grossCommission
  const earned = position?.earnedAmount ?? commission.earnedAmount ?? 0
  const received =
    position?.receivedFromPartnerAmount ?? commission.receivedAmount ?? 0
  const payable =
    position?.payableToBrokerAmount ??
    commission.payableAmount ??
    (commission.status === 'expected' || commission.status === 'paid'
      ? commission.consultantAmount
      : 0)
  const paidToBroker =
    position?.paidToBrokerAmount ?? commission.paidToBrokerAmount ?? 0

  return { expected, earned, received, payable, paidToBroker }
}

export function deriveCommissionStatus (
  commission: Commission & CommissionLifecycleAmounts,
  position?: CommissionPosition
): CommissionStatus {
  const amounts = resolveCommissionAmounts(commission, position)

  if (
    amounts.paidToBroker > 0 &&
    amounts.paidToBroker >= amounts.payable &&
    amounts.payable > 0
  ) {
    return 'paid'
  }

  if (
    amounts.earned > 0 ||
    amounts.received > 0 ||
    commission.status === 'expected' ||
    commission.status === 'paid'
  ) {
    return 'expected'
  }

  return 'pipeline'
}