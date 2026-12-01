import { demoDeals } from '@/data/demo/deals'
import { FinanceWorkspace } from '@/components/finance/finance-workspace'
import { PageHeader } from '@/components/layout/page-header'

export default function FinancePage () {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        description="Operational view of agency receivables, third-party customer obligations, milestones, and commissions across active deals."
      />
      <FinanceWorkspace deals={demoDeals} />
    </div>
  )
}