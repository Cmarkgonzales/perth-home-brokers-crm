'use client'

import { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { InvoiceLineItem } from '@/domain/finance/finance.types'
import type { InvoiceTemplate } from '@/domain/finance/invoice-template.types'
import {
  agencyInvoiceFromTemplate,
  calculateInvoiceAmounts,
} from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { DEMO_TODAY } from '@/lib/constants'
import { AgencyInvoicePdfPreview } from '@/components/finance/agency-invoice-pdf-preview'
import {
  createCustomInvoiceTemplateId,
  useFinanceStore,
} from '@/components/finance/use-finance-store'
import { formatCurrency } from '@/lib/formatting'
import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { PageHeader } from '@/components/layout/page-header'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface InvoiceTemplateFormProps {
  mode: 'create' | 'edit' | 'view'
  template?: InvoiceTemplate
}

function emptyLine (): InvoiceLineItem {
  return { description: '', quantity: 1, unitPriceExGst: 0 }
}

export function InvoiceTemplateForm ({
  mode: initialMode,
  template: initialTemplate,
}: InvoiceTemplateFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const forceEdit = searchParams.get('edit') === '1'
  const { upsertCustomInvoiceTemplate, archiveCustomInvoiceTemplate } =
    useFinanceStore()

  const editable = initialMode === 'create' || initialMode === 'edit' || forceEdit
  const readOnly = !editable

  const [name, setName] = useState(initialTemplate?.name ?? '')
  const [description, setDescription] = useState(initialTemplate?.description ?? '')
  const [defaultDueDays, setDefaultDueDays] = useState(
    String(initialTemplate?.defaultDueDays ?? 14)
  )
  const [paymentTermsNote, setPaymentTermsNote] = useState(
    initialTemplate?.paymentTermsNote ?? ''
  )
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>(
    initialTemplate?.lineItems.length
      ? initialTemplate.lineItems.map((line) => ({ ...line }))
      : [emptyLine()]
  )

  const amounts = useMemo(
    () => calculateInvoiceAmounts(lineItems, GST_RATE),
    [lineItems]
  )

  const invoicePreview = useMemo(() => {
    const validLines = lineItems.filter(
      (line) => line.description.trim() && line.unitPriceExGst > 0
    )
    if (validLines.length === 0) return null
    const previewTemplate: InvoiceTemplate = {
      id: 'preview',
      name: name.trim() || 'Untitled template',
      origin: 'custom',
      description: description.trim() || undefined,
      lineItems: validLines,
      defaultDueDays: Number(defaultDueDays) || undefined,
      paymentTermsNote: paymentTermsNote.trim() || undefined,
    }
    return agencyInvoiceFromTemplate(previewTemplate, DEMO_TODAY)
  }, [name, description, lineItems, defaultDueDays, paymentTermsNote])

  function updateLine (
    index: number,
    patch: Partial<InvoiceLineItem>
  ) {
    setLineItems((current) =>
      current.map((line, i) => (i === index ? { ...line, ...patch } : line))
    )
  }

  function addLine () {
    setLineItems((current) => [...current, emptyLine()])
  }

  function removeLine (index: number) {
    setLineItems((current) =>
      current.length <= 1 ? current : current.filter((_, i) => i !== index)
    )
  }

  function handleSave () {
    if (!name.trim()) return
    const validLines = lineItems.filter(
      (line) => line.description.trim() && line.unitPriceExGst > 0
    )
    if (validLines.length === 0) return

    const id =
      initialTemplate?.origin === 'custom' && initialTemplate.id
        ? initialTemplate.id
        : createCustomInvoiceTemplateId()

    upsertCustomInvoiceTemplate({
      id,
      name: name.trim(),
      origin: 'custom',
      description: description.trim() || undefined,
      lineItems: validLines,
      defaultDueDays: Number(defaultDueDays) || undefined,
      paymentTermsNote: paymentTermsNote.trim() || undefined,
    })
    router.push(`/finance/templates/${id}`)
  }

  function handleArchive () {
    if (!initialTemplate || initialTemplate.origin !== 'custom') return
    archiveCustomInvoiceTemplate(initialTemplate.id)
    router.push('/finance/templates')
  }

  const title =
    initialMode === 'create'
      ? 'New invoice template'
      : readOnly
        ? initialTemplate?.name ?? 'Invoice template'
        : 'Edit invoice template'

  const headerDescription =
    initialMode === 'create'
      ? 'Define line items, due terms, and payment notes for agency invoices.'
      : readOnly && initialTemplate?.origin === 'catalog'
        ? 'Catalog templates are read-only. Duplicate to customize.'
        : 'Update line items and terms for this custom template.'

  const breadcrumbCurrent =
    initialMode === 'create'
      ? 'New template'
      : readOnly
        ? initialTemplate?.name ?? 'Template'
        : 'Edit template'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageBreadcrumb
        items={[
          { href: '/finance', label: 'Finance' },
          { href: '/finance/templates', label: 'Invoice templates' },
          { label: breadcrumbCurrent },
        ]}
      />

      <PageHeader title={title} description={headerDescription} />

      <Card className="border-border shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Template details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField label="Name" htmlFor="inv-tpl-name" required>
            <Input
              id="inv-tpl-name"
              value={name}
              disabled={readOnly}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Description" htmlFor="inv-tpl-desc">
            <Textarea
              id="inv-tpl-desc"
              value={description}
              disabled={readOnly}
              rows={3}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Due days after issue" htmlFor="inv-tpl-due">
              <Input
                id="inv-tpl-due"
                type="number"
                min={0}
                disabled={readOnly}
                value={defaultDueDays}
                onChange={(e) => setDefaultDueDays(e.target.value)}
              />
            </FormField>
            <FormField label="Payment terms note" htmlFor="inv-tpl-terms">
              <Input
                id="inv-tpl-terms"
                disabled={readOnly}
                value={paymentTermsNote}
                onChange={(e) => setPaymentTermsNote(e.target.value)}
              />
            </FormField>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Line items</CardTitle>
          {editable ? (
            <Button type="button" variant="secondary" size="sm" onClick={addLine}>
              Add line
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          {lineItems.map((line, index) => (
            <div
              key={index}
              className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_5rem_7rem_auto]"
            >
              <FormField
                label="Description"
                htmlFor={`line-desc-${index}`}
                className="sm:col-span-1"
              >
                <Input
                  id={`line-desc-${index}`}
                  disabled={readOnly}
                  value={line.description}
                  onChange={(e) =>
                    updateLine(index, { description: e.target.value })
                  }
                />
              </FormField>
              <FormField label="Qty" htmlFor={`line-qty-${index}`}>
                <Input
                  id={`line-qty-${index}`}
                  type="number"
                  min={1}
                  disabled={readOnly}
                  value={line.quantity}
                  onChange={(e) =>
                    updateLine(index, {
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </FormField>
              <FormField label="Ex GST" htmlFor={`line-price-${index}`}>
                <Input
                  id={`line-price-${index}`}
                  type="number"
                  min={0}
                  step="0.01"
                  disabled={readOnly}
                  value={line.unitPriceExGst}
                  onChange={(e) =>
                    updateLine(index, {
                      unitPriceExGst: Number(e.target.value) || 0,
                    })
                  }
                />
              </FormField>
              {editable ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="self-end"
                  onClick={() => removeLine(index)}
                >
                  Remove
                </Button>
              ) : null}
            </div>
          ))}
          <dl className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-sm">
            <TemplateAmountRow label="Subtotal ex GST" value={formatCurrency(amounts.subtotalExGst)} />
            <TemplateAmountRow label={`GST (${GST_RATE * 100}%)`} value={formatCurrency(amounts.gstAmount)} />
            <TemplateAmountRow
              label="Total inc GST"
              value={formatCurrency(amounts.totalIncGst)}
              emphasis
            />
          </dl>
        </CardContent>
      </Card>

      {invoicePreview ? (
        <div className="space-y-2">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Invoice document preview
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              PDF-style layout for the agency tax invoice sent to clients.
            </p>
          </div>
          <AgencyInvoicePdfPreview
            invoice={{
              ...invoicePreview,
              templateName: name.trim() || invoicePreview.templateName,
            }}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {editable ? (
          <Button type="button" onClick={handleSave}>
            Save template
          </Button>
        ) : null}
        {readOnly && initialTemplate?.origin === 'catalog' ? (
          <ButtonLink
            href={`/finance/templates/new?duplicateFrom=${initialTemplate.id}`}
            variant="brand"
          >
            Duplicate as custom
          </ButtonLink>
        ) : null}
        {readOnly && initialTemplate?.origin === 'custom' ? (
          <ButtonLink
            href={`/finance/templates/${initialTemplate.id}?edit=1`}
            variant="secondary"
          >
            Edit
          </ButtonLink>
        ) : null}
        {initialTemplate?.origin === 'custom' && (editable || forceEdit) ? (
          <Button
            type="button"
            variant="destructive"
            onClick={handleArchive}
          >
            Archive
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function TemplateAmountRow ({
  label,
  value,
  emphasis,
}: {
  label: string
  value: string
  emphasis?: boolean
}) {
  return (
    <div>
      <dt className="text-xs text-text-tertiary">{label}</dt>
      <dd
        className={
          emphasis
            ? 'font-semibold tabular-nums text-text-primary'
            : 'tabular-nums text-text-primary'
        }
      >
        {value}
      </dd>
    </div>
  )
}
