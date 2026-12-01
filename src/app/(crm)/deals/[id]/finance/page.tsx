import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  getClientById,
  getCommissionByDealId,
  getDealById,
  getPackageConfigForDeal,
} from '@/data/demo'
import { DealFinanceWorkspace } from '@/components/finance/deal-finance-workspace'
import { PageHeader } from '@/components/layout/page-header'

export default async function DealFinancePage ({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const deal = getDealById(id)

  if (!deal) {
    notFound()
  }

  const client = getClientById(deal.clientId)
  const packageConfig = getPackageConfigForDeal(deal.id)
  const commission = getCommissionByDealId(deal.id)

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2 text-sm text-text-tertiary">
          <li>
            <Link href="/deals" className="hover:text-text-primary">
              Deals
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link href={`/deals/${deal.id}`} className="hover:text-text-primary">
              {deal.name}
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li className="text-text-secondary">Finance</li>
        </ol>
      </nav>

      <PageHeader
        title="Deal finance"
        description={`Financial profile for ${deal.name}. Package value, agency receivables, and third-party obligations are tracked separately.`}
      />

      <DealFinanceWorkspace
        deal={deal}
        clientName={client?.name}
        packageConfig={packageConfig}
        commission={commission}
      />
    </div>
  )
}