import type { AgencyInvoice } from '@/domain/finance/finance.types'
import { calculateInvoiceAmounts } from '@/domain/finance/invoice-template-utils'
import { GST_RATE } from '@/domain/finance/finance.constants'
import { formatCurrency, formatDate } from '@/lib/formatting'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface AgencyInvoicePdfPreviewProps {
  invoice: AgencyInvoice
  clientName?: string
  className?: string
}

export function AgencyInvoicePdfPreview ({
  invoice,
  clientName = 'Customer name',
  className,
}: AgencyInvoicePdfPreviewProps) {
  const amounts = calculateInvoiceAmounts(invoice.lineItems, GST_RATE)
  const issueLabel = invoice.issuedAt
    ? formatDate(invoice.issuedAt)
    : invoice.status === 'draft'
      ? 'On issue'
      : '—'

  const invoiceRef =
    invoice.invoiceNumber ?? (invoice.status === 'draft' ? 'DRAFT' : '—')

  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-[#ECECEA] p-3 sm:p-5',
        className
      )}
    >
      <article
        className="mx-auto max-w-[42rem] bg-white text-[13px] leading-relaxed text-text-primary shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.08)]"
        aria-label="Invoice preview"
      >
        <div className="border-b border-[#D8D8D5] px-6 py-5 sm:px-8 sm:py-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-lg font-semibold tracking-tight">
                <span className="text-phb-red">PHB</span>
                <span className="text-text-primary"> Perth Home Brokers</span>
              </p>
              <p className="mt-1 text-xs text-text-tertiary">
                ABN 12 345 678 901 · Perth, WA
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold tracking-[0.12em] text-text-tertiary uppercase">
                Tax invoice
              </p>
              {invoice.status === 'draft' ? (
                <Badge
                  variant="outline"
                  className="mt-1 border-warning/40 bg-warning/10 text-warning"
                >
                  Draft preview
                </Badge>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-6 px-6 py-5 sm:grid-cols-2 sm:px-8 sm:py-6">
          <PreviewSection title="Bill to">
            <p className="font-medium text-text-primary">{clientName}</p>
            {invoice.templateName ? (
              <p className="mt-1 text-text-secondary">
                Re: {invoice.templateName}
              </p>
            ) : null}
          </PreviewSection>
          <PreviewSection title="Invoice details">
            <dl className="space-y-1.5 text-sm">
              <PdfMetaRow label="Invoice #" value={invoiceRef} />
              <PdfMetaRow label="Issue date" value={issueLabel} />
              <PdfMetaRow
                label="Due date"
                value={invoice.dueDate ? formatDate(invoice.dueDate) : '—'}
              />
            </dl>
          </PreviewSection>
        </div>

        <div className="border-t border-[#E5E5E3]" role="presentation" />

        <div className="px-6 py-4 sm:px-8">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#D8D8D5]">
                <th className="pb-2 pr-2 font-semibold text-text-secondary">
                  Description
                </th>
                <th className="pb-2 pr-2 text-right font-semibold text-text-secondary">
                  Qty
                </th>
                <th className="pb-2 pr-2 text-right font-semibold text-text-secondary">
                  Unit (ex GST)
                </th>
                <th className="pb-2 text-right font-semibold text-text-secondary">
                  Amount (ex GST)
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((line, index) => (
                <tr
                  key={index}
                  className="border-b border-[#ECECEA] align-top"
                >
                  <td className="py-2.5 pr-2 text-text-primary">
                    {line.description}
                  </td>
                  <td className="py-2.5 pr-2 text-right tabular-nums">
                    {line.quantity}
                  </td>
                  <td className="py-2.5 pr-2 text-right tabular-nums">
                    {formatCurrency(line.unitPriceExGst)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums font-medium">
                    {formatCurrency(line.quantity * line.unitPriceExGst)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end px-6 pb-5 sm:px-8 sm:pb-6">
          <dl className="w-full max-w-[14rem] space-y-1.5 border border-[#E5E5E3] bg-[#FAFAF9] px-4 py-3 text-sm">
            <PdfTotalRow
              label="Subtotal (ex GST)"
              value={formatCurrency(amounts.subtotalExGst)}
            />
            <PdfTotalRow
              label={`GST (${GST_RATE * 100}%)`}
              value={formatCurrency(amounts.gstAmount)}
            />
            <PdfTotalRow
              label="Total (inc GST)"
              value={formatCurrency(amounts.totalIncGst)}
              emphasis
            />
          </dl>
        </div>

        <div className="border-t border-[#E5E5E3]" role="presentation" />

        <footer className="space-y-3 px-6 py-5 text-xs text-text-secondary sm:px-8 sm:py-6">
          {invoice.paymentTermsNote ? (
            <p>
              <span className="font-semibold text-text-primary">
                Payment terms:{' '}
              </span>
              {invoice.paymentTermsNote}
            </p>
          ) : null}
          {invoice.notes ? (
            <p>
              <span className="font-semibold text-text-primary">Notes: </span>
              {invoice.notes}
            </p>
          ) : null}
          <p className="text-text-tertiary">
            Bank: BSB 000-000 · Account 1234 5678 · Reference {invoiceRef}
          </p>
        </footer>
      </article>
    </div>
  )
}

function PreviewSection ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section>
      <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-text-tertiary uppercase">
        {title}
      </h3>
      {children}
    </section>
  )
}

function PdfMetaRow ({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="font-medium tabular-nums text-text-primary">{value}</dd>
    </div>
  )
}

function PdfTotalRow ({
  label,
  value,
  emphasis,
}: {
  label: string
  value: string
  emphasis?: boolean
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt
        className={
          emphasis ? 'font-semibold text-text-primary' : 'text-text-secondary'
        }
      >
        {label}
      </dt>
      <dd
        className={
          emphasis
            ? 'text-base font-semibold tabular-nums text-text-primary'
            : 'tabular-nums text-text-primary'
        }
      >
        {value}
      </dd>
    </div>
  )
}