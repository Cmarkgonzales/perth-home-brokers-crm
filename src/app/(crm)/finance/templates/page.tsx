import { demoDeals } from '@/data/demo/deals'
import { InvoiceTemplatesWorkspace } from '@/components/finance/invoice-templates-workspace'

export default function InvoiceTemplatesPage () {
  return <InvoiceTemplatesWorkspace deals={demoDeals} />
}