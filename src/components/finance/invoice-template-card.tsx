'use client'

import type { InvoiceTemplate } from '@/domain/finance/invoice-template.types'
import { calculateInvoiceAmounts } from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { formatCurrency } from '@/lib/formatting'
import { Badge } from '@/components/ui/badge'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface InvoiceTemplateCardProps {
  template: InvoiceTemplate
  onCreateOnDeal?: () => void
}

export function InvoiceTemplateCard ({
  template,
  onCreateOnDeal,
}: InvoiceTemplateCardProps) {
  const amounts = calculateInvoiceAmounts(template.lineItems, GST_RATE)

  return (
    <Card className="border-border shadow-none">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div className="min-w-0">
          <CardTitle className="text-base font-semibold">
            {template.name}
          </CardTitle>
          {template.description ? (
            <p className="mt-1 text-sm text-text-secondary line-clamp-2">
              {template.description}
            </p>
          ) : null}
        </div>
        <Badge variant="outline" className="shrink-0 capitalize">
          {template.origin}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <MetricItem label="Ex GST" value={formatCurrency(amounts.subtotalExGst)} />
          <MetricItem label="GST" value={formatCurrency(amounts.gstAmount)} />
          <MetricItem
            label="Total inc GST"
            value={formatCurrency(amounts.totalIncGst)}
            emphasis
          />
          <MetricItem
            label="Line items"
            value={String(template.lineItems.length)}
          />
        </dl>
        {template.paymentTermsNote ? (
          <p className="text-xs text-text-tertiary">{template.paymentTermsNote}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {onCreateOnDeal ? (
            <Button
              type="button"
              variant="brand"
              size="sm"
              onClick={onCreateOnDeal}
            >
              Create on deal
            </Button>
          ) : null}
          <ButtonLink
            href={`/finance/templates/${template.id}`}
            variant="secondary"
            size="sm"
          >
            View
          </ButtonLink>
          {template.origin === 'custom' ? (
            <ButtonLink
              href={`/finance/templates/${template.id}?edit=1`}
              variant="ghost"
              size="sm"
            >
              Edit
            </ButtonLink>
          ) : (
            <ButtonLink
              href={`/finance/templates/new?duplicateFrom=${template.id}`}
              variant="ghost"
              size="sm"
            >
              Duplicate
            </ButtonLink>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function MetricItem ({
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