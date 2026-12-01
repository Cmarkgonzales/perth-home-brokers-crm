'use client'

import type { Deal } from '@/domain/deals/deal.types'
import type { Invoice, Payment } from '@/domain/finance/finance.types'
import type { DealFinancialSummary } from '@/domain/finance/finance.types'
import { invoiceBalance, sumPaymentsForInvoice } from '@/domain/finance/finance-summary'
import { formatCurrency } from '@/lib/formatting'
import { AgencyInvoicePdfPreview } from '@/components/finance/agency-invoice-pdf-preview'
import { InvoiceStatusBadge } from '@/components/finance/invoice-status-badge'
import { DealFinanceSummaryStrip } from '@/components/finance/deal-finance-summary-strip'
import { Badge } from '@/components/ui/badge'
import { Button, ButtonLink } from '@/components/ui/button'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface InvoiceDetailSheetProps {
  invoice: Invoice | null
  deal: Deal
  clientName?: string
  payments: Payment[]
  summary: DealFinancialSummary
  open: boolean
  onOpenChange: (open: boolean) => void
  onRecordPayment?: () => void
  onIssue?: () => void
}

export function InvoiceDetailSheet ({
  invoice,
  deal,
  clientName,
  payments,
  summary,
  open,
  onOpenChange,
  onRecordPayment,
  onIssue,
}: InvoiceDetailSheetProps) {
  if (!invoice) return null

  const balance = invoiceBalance(invoice, payments)
  const paid = sumPaymentsForInvoice(invoice.id, payments, {
    agencyOnly: invoice.issuer === 'agency',
    verifiedOnly: invoice.issuer === 'third-party',
  })
  const invoicePayments = payments.filter((p) => p.invoiceId === invoice.id)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>
            {invoice.issuer === 'agency'
              ? invoice.invoiceNumber ?? 'Agency invoice (draft)'
              : invoice.externalIssuerName}
          </SheetTitle>
          <SheetDescription>
            {deal.name}
            {clientName ? ` · ${clientName}` : ''}
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="max-h-[70vh] space-y-5 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2">
            <InvoiceStatusBadge invoice={invoice} />
            {invoice.issuer === 'agency' && invoice.templateName ? (
              <Badge variant="outline">{invoice.templateName}</Badge>
            ) : null}
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Detail label="Total inc GST" value={formatCurrency(invoice.totalIncGst)} />
            <Detail label="Balance due" value={formatCurrency(balance)} emphasis={balance > 0} />
            <Detail label="Paid to date" value={formatCurrency(paid)} />
          </dl>

          {invoice.issuer === 'agency' ? (
            <AgencyInvoicePdfPreview
              invoice={invoice}
              clientName={clientName ?? 'Customer'}
              className="rounded-md border-0 bg-transparent p-0"
            />
          ) : (
            <p className="text-sm text-text-secondary">
              Third-party invoice details are captured for milestone tracking only.
              {invoice.evidenceNote ? ` ${invoice.evidenceNote}` : ''}
            </p>
          )}

          {invoicePayments.length > 0 ? (
            <section>
              <h3 className="mb-2 text-sm font-semibold text-text-primary">
                Payments on this invoice
              </h3>
              <ul className="space-y-2 text-sm">
                {invoicePayments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex justify-between gap-3 text-text-secondary"
                  >
                    <span>
                      {payment.paidAt} · {payment.method}
                    </span>
                    <span className="tabular-nums text-text-primary">
                      {formatCurrency(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h3 className="mb-2 text-sm font-semibold text-text-primary">
              Deal financial summary
            </h3>
            <DealFinanceSummaryStrip summary={summary} compact />
          </section>

          <ButtonLink
            href={`/deals/${deal.id}/finance`}
            variant="outline"
            size="sm"
            className="w-full"
          >
            Open deal finance
          </ButtonLink>
        </SheetBody>

        <SheetFooter className="flex-row gap-2">
          {invoice.issuer === 'agency' && invoice.status === 'draft' && onIssue ? (
            <Button type="button" variant="brand" onClick={onIssue}>
              Issue invoice
            </Button>
          ) : null}
          {balance > 0 && invoice.status !== 'draft' && onRecordPayment ? (
            <Button type="button" variant="secondary" onClick={onRecordPayment}>
              Record payment
            </Button>
          ) : null}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function Detail ({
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
      <dt className="text-text-tertiary">{label}</dt>
      <dd
        className={
          emphasis
            ? 'font-semibold tabular-nums text-danger'
            : 'tabular-nums text-text-primary'
        }
      >
        {value}
      </dd>
    </div>
  )
}