'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { mergeInvoiceTemplates } from '@/domain/finance/invoice-template-utils'
import { demoCatalogInvoiceTemplates } from '@/data/demo/invoice-templates'
import { useFinanceStore } from '@/components/finance/use-finance-store'
import { calculateInvoiceAmounts } from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { formatCurrency } from '@/lib/formatting'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'

interface CreateInvoiceFromTemplateDialogProps {
  dealId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: () => void
}

export function CreateInvoiceFromTemplateDialog ({
  dealId,
  open,
  onOpenChange,
  onCreated,
}: CreateInvoiceFromTemplateDialogProps) {
  const finance = useFinanceStore()
  const templates = useMemo(
    () =>
      mergeInvoiceTemplates(
        demoCatalogInvoiceTemplates,
        finance.state.invoiceTemplates
      ),
    [finance.state.invoiceTemplates]
  )

  const [templateId, setTemplateId] = useState(templates[0]?.id ?? '')

  const selected = templates.find((template) => template.id === templateId)
  const preview = selected
    ? calculateInvoiceAmounts(selected.lineItems, GST_RATE)
    : null

  function handleCreate () {
    if (!templateId) return
    finance.createAgencyDraftFromTemplate(dealId, templateId)
    onOpenChange(false)
    onCreated?.()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create invoice from template</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          <div>
            <label
              htmlFor="inv-template-select"
              className="text-sm font-medium text-text-primary"
            >
              Template
            </label>
            <Select
              id="inv-template-select"
              className="mt-1.5"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </Select>
          </div>
          {selected?.description ? (
            <p className="text-sm text-text-secondary">{selected.description}</p>
          ) : null}
          {selected?.paymentTermsNote ? (
            <p className="text-sm text-text-secondary">
              Payment terms: {selected.paymentTermsNote}
            </p>
          ) : null}
          {preview ? (
            <p className="text-sm tabular-nums text-text-primary">
              Draft total: {formatCurrency(preview.totalIncGst)} inc GST
            </p>
          ) : null}
          <p className="text-xs text-text-tertiary">
            Creates an agency obligation and draft invoice on this deal. Issue
            the invoice when ready to send to the customer.{' '}
            <Link href="/finance/templates" className="text-text-primary hover:underline">
              Manage templates
            </Link>
          </p>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate}>Create draft</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}