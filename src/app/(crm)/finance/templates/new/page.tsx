import { InvoiceTemplateFormClient } from '@/components/finance/invoice-template-form-client'

export default async function NewInvoiceTemplatePage ({
  searchParams,
}: {
  searchParams: Promise<{ duplicateFrom?: string | string[] }>
}) {
  const params = await searchParams
  const duplicateFrom =
    typeof params.duplicateFrom === 'string' ? params.duplicateFrom : undefined

  return (
    <InvoiceTemplateFormClient
      mode="create"
      duplicateFromId={duplicateFrom}
    />
  )
}