'use client'

import { useMemo } from 'react'
import { notFound } from 'next/navigation'
import { getCatalogInvoiceTemplateById } from '@/data/demo/invoice-templates'
import {
  InvoiceTemplateForm,
} from '@/components/finance/invoice-template-form'
import { useFinanceStore } from '@/components/finance/use-finance-store'

interface InvoiceTemplateFormClientProps {
  mode: 'create' | 'edit' | 'view'
  templateId?: string
  duplicateFromId?: string
}

export function InvoiceTemplateFormClient ({
  mode,
  templateId,
  duplicateFromId,
}: InvoiceTemplateFormClientProps) {
  const { getInvoiceTemplate } = useFinanceStore()

  const template = useMemo(() => {
    if (duplicateFromId) {
      const source = getCatalogInvoiceTemplateById(duplicateFromId)
      if (!source) return undefined
      return {
        ...source,
        id: '',
        name: `${source.name} (copy)`,
        origin: 'custom' as const,
      }
    }
    if (!templateId) return undefined
    return getInvoiceTemplate(templateId)
  }, [duplicateFromId, templateId, getInvoiceTemplate])

  if (mode !== 'create' && !template) {
    notFound()
  }

  return (
    <InvoiceTemplateForm
      mode={duplicateFromId ? 'create' : mode}
      template={template}
    />
  )
}