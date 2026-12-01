import { InvoiceTemplateFormClient } from '@/components/finance/invoice-template-form-client'

export default async function InvoiceTemplateDetailPage ({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <InvoiceTemplateFormClient mode="view" templateId={id} />
}