'use client'

import { useMemo, useState } from 'react'
import type { Commission, CommissionStatus } from '@/domain/commissions/commission.types'
import { mergeAllCommissions } from '@/domain/commissions/merge-commission-finance'
import { summariseCommissions } from '@/data/demo/commissions'
import { useFinanceStore } from '@/components/finance/use-finance-store'
import { CommissionPreview } from '@/components/commissions/commission-preview'
import { CommissionSummaryCards } from '@/components/commissions/commission-summary-cards'
import { CommissionTable } from '@/components/commissions/commission-table'

interface CommissionsWorkspaceProps {
  commissions: Commission[]
  initialDealId?: string
}

export function CommissionsWorkspace ({
  commissions,
  initialDealId,
}: CommissionsWorkspaceProps) {
  const finance = useFinanceStore()
  const items = useMemo(
    () => mergeAllCommissions(commissions, finance.state),
    [commissions, finance.state]
  )
  const initial =
    items.find((commission) => commission.dealId === initialDealId) ??
    items[0]
  const [selectedId, setSelectedId] = useState(initial?.id)
  const selected =
    items.find((commission) => commission.id === selectedId) ??
    items[0] ??
    null
  const summary = summariseCommissions(items)

  function handleStatusChange (
    commissionId: string,
    status: CommissionStatus
  ) {
    const commission = items.find((item) => item.id === commissionId)
    if (!commission) return

    if (status === 'expected') {
      finance.markCommissionEarned(commission.dealId)
    }

    if (status === 'paid') {
      finance.markCommissionEarned(commission.dealId)
      finance.recordCommissionReceipt(
        commission.dealId,
        commission.grossCommission
      )
      finance.approveBrokerPayout(commission.dealId)
      finance.markBrokerPaid(commission.dealId)
    }
  }

  return (
    <>
      <CommissionSummaryCards summary={summary} />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <CommissionTable
          commissions={items}
          selectedId={selected?.id}
          onSelect={setSelectedId}
        />
        <div className="lg:sticky lg:top-0">
          <CommissionPreview
            commission={selected}
            onStatusChange={handleStatusChange}
          />
        </div>
      </div>
    </>
  )
}
