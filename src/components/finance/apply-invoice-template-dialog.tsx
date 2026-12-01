'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { Deal } from '@/domain/deals/deal.types'
import { calculateInvoiceAmounts } from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { useFinanceStore } from '@/components/finance/use-finance-store'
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

interface ApplyInvoiceTemplateDialogProps {
  deals: Deal[]
  templateId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onApplied?: (dealId: string) => void
}

export function ApplyInvoiceTemplateDialog ({
  deals,
  templateId,
  open,
  onOpenChange,
  onApplied,
}: ApplyInvoiceTemplateDialogProps) {
  const finance = useFinanceStore()
  const template = finance.getInvoiceTemplate(templateId)
  const activeDeals = useMemo(
    () => deals.filter((deal) => deal.stage !== 'settlement'),
    [deals]
  )

  const [dealId, setDealId] = useState(activeDeals[0]?.id ?? '')

  const preview = template
    ? calculateInvoiceAmounts(template.lineItems, GST_RATE)
    : null

  function handleApply () {
    if (!dealId || !templateId) return
    finance.createAgencyDraftFromTemplate(dealId, templateId)
    onOpenChange(false)
    onApplied?.(dealId)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create agency draft on deal</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4">
          {template ? (
            <p className="text-sm text-text-secondary">
              Template:{' '}
              <span className="font-medium text-text-primary">
                {template.name}
              </span>
            </p>
          ) : null}
          <div>
            <label
              htmlFor="inv-apply-deal"
              className="text-sm font-medium text-text-primary"
            >
              Deal
            </label>
            <Select
              id="inv-apply-deal"
              className="mt-1.5"
              value={dealId}
              onChange={(e) => setDealId(e.target.value)}
            >
              {activeDeals.map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.name}
                </option>
              ))}
            </Select>
          </div>
          {preview ? (
            <p className="text-sm tabular-nums text-text-primary">
              Draft total: {formatCurrency(preview.totalIncGst)} inc GST
            </p>
          ) : null}
          <p className="text-xs text-text-tertiary">
            Creates an obligation and draft agency invoice on the deal finance
            tab. Issue when ready to bill the client.{' '}
            <Link href="/finance" className="text-text-primary hover:underline">
              Finance workspace
            </Link>
          </p>
        </DialogBody>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="brand" onClick={handleApply} disabled={!dealId}>
            Create draft
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}