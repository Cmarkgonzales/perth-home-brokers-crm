'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { FilePlus } from 'lucide-react'
import type { Deal } from '@/domain/deals/deal.types'
import type { AgencyInvoice } from '@/domain/finance/finance.types'
import { getDealFinanceSummary } from '@/domain/finance/finance-deal'
import { invoiceBalance } from '@/domain/finance/finance-summary'
import { mergeInvoiceTemplates } from '@/domain/finance/invoice-template-utils'
import { demoCatalogInvoiceTemplates } from '@/data/demo/invoice-templates'
import { getClientById } from '@/data/demo/helpers'
import { useFinanceStore } from '@/components/finance/use-finance-store'
import { ApplyInvoiceTemplateDialog } from '@/components/finance/apply-invoice-template-dialog'
import { InvoiceDetailSheet } from '@/components/finance/invoice-detail-sheet'
import { InvoiceTemplateCard } from '@/components/finance/invoice-template-card'
import { InvoiceStatusBadge } from '@/components/finance/invoice-status-badge'
import { formatCurrency, formatDate } from '@/lib/formatting'
import { ButtonLink } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageBreadcrumb } from '@/components/layout/page-breadcrumb'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface InvoiceTemplatesWorkspaceProps {
  deals: Deal[]
}

export function InvoiceTemplatesWorkspace ({ deals }: InvoiceTemplatesWorkspaceProps) {
  const finance = useFinanceStore()
  const [applyTemplateId, setApplyTemplateId] = useState<string | null>(null)
  const [detailInvoice, setDetailInvoice] = useState<AgencyInvoice | null>(null)

  const templates = useMemo(
    () =>
      mergeInvoiceTemplates(
        demoCatalogInvoiceTemplates,
        finance.state.invoiceTemplates
      ),
    [finance.state.invoiceTemplates]
  )

  const dealById = useMemo(
    () => new Map(deals.map((deal) => [deal.id, deal])),
    [deals]
  )

  const agencyInvoices = useMemo(
    () =>
      finance.state.invoices.filter(
        (inv): inv is AgencyInvoice => inv.issuer === 'agency'
      ),
    [finance.state.invoices]
  )

  const draftCount = agencyInvoices.filter((inv) => inv.status === 'draft').length
  const templateLinkedCount = agencyInvoices.filter(
    (inv) => inv.templateId
  ).length

  const sortedAgencyInvoices = useMemo(
    () =>
      [...agencyInvoices].sort((a, b) => {
        if (a.status === 'draft' && b.status !== 'draft') return -1
        if (b.status === 'draft' && a.status !== 'draft') return 1
        return (b.issuedAt ?? b.dueDate ?? '').localeCompare(
          a.issuedAt ?? a.dueDate ?? ''
        )
      }),
    [agencyInvoices]
  )

  const detailDeal = detailInvoice
    ? dealById.get(detailInvoice.dealId)
    : undefined

  const detailSummary =
    detailDeal && detailInvoice
      ? getDealFinanceSummary(detailDeal, finance.state)
      : null

  function openInvoiceDetail (invoice: AgencyInvoice) {
    setDetailInvoice(invoice)
  }

  return (
    <div className="space-y-6">
      <PageBreadcrumb
        items={[
          { href: '/finance', label: 'Finance' },
          { label: 'Invoice templates' },
        ]}
      />

      <PageHeader
        title="Invoice templates"
        description="Define agency invoice layouts, create drafts on deals, and track issued invoices alongside the finance workspace."
        actions={
          <ButtonLink
            href="/finance/templates/new"
            variant="brand"
            size="sm"
            className="w-full sm:w-auto"
          >
            <FilePlus className="size-3.5" aria-hidden />
            New template
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Templates" value={String(templates.length)} />
        <MetricCard label="Agency drafts" value={String(draftCount)} />
        <MetricCard
          label="From templates"
          value={String(templateLinkedCount)}
          hint="Issued and draft invoices"
        />
      </div>

      <Card className="border-border shadow-none">
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">
              Agency invoicing pipeline
            </CardTitle>
            <p className="mt-1 text-sm text-text-secondary">
              Draft and issued agency invoices across active deals. Issue and
              record payments from deal finance.
            </p>
          </div>
          <ButtonLink href="/finance" variant="outline" size="sm">
            Finance workspace
          </ButtonLink>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Deal</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Template</TableHead>
                <TableHead>Issue / due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead className="w-[1%]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAgencyInvoices.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-text-secondary"
                  >
                    No agency invoices yet. Apply a template to a deal to create a
                    draft.
                  </TableCell>
                </TableRow>
              ) : (
                sortedAgencyInvoices.map((invoice) => {
                  const deal = dealById.get(invoice.dealId)
                  const balance = invoiceBalance(invoice, finance.state.payments)
                  return (
                    <TableRow key={invoice.id}>
                      <TableCell>
                        <Link
                          href={`/deals/${invoice.dealId}/finance`}
                          className="font-medium text-text-primary hover:underline"
                        >
                          {deal?.name ?? invoice.dealId}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {invoice.invoiceNumber ?? 'Draft'}
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {invoice.templateName ?? '—'}
                      </TableCell>
                      <TableCell className="text-sm text-text-secondary">
                        {invoice.issuedAt
                          ? formatDate(invoice.issuedAt)
                          : '—'}
                        {invoice.dueDate ? (
                          <span className="block text-xs text-text-tertiary">
                            Due {formatDate(invoice.dueDate)}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <InvoiceStatusBadge invoice={invoice} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(balance)}
                      </TableCell>
                      <TableCell>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openInvoiceDetail(invoice)}
                        >
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">
          Template library
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <InvoiceTemplateCard
              key={template.id}
              template={template}
              onCreateOnDeal={() => setApplyTemplateId(template.id)}
            />
          ))}
        </div>
      </section>

      {applyTemplateId ? (
        <ApplyInvoiceTemplateDialog
          key={applyTemplateId}
          deals={deals}
          templateId={applyTemplateId}
          open={applyTemplateId !== null}
          onOpenChange={(open) => {
            if (!open) setApplyTemplateId(null)
          }}
        />
      ) : null}

      {detailInvoice && detailDeal && detailSummary ? (
        <InvoiceDetailSheet
          invoice={detailInvoice}
          deal={detailDeal}
          clientName={getClientById(detailDeal.clientId)?.name}
          payments={finance.state.payments.filter(
            (p) => p.dealId === detailDeal.id
          )}
          summary={detailSummary}
          open={detailInvoice !== null}
          onOpenChange={(open) => {
            if (!open) setDetailInvoice(null)
          }}
          onIssue={() => {
            finance.issueAgencyInvoiceById(detailInvoice.id)
            setDetailInvoice(null)
          }}
        />
      ) : null}
    </div>
  )
}

function MetricCard ({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <Card className="border-border shadow-none">
      <CardContent className="px-4 py-4">
        <p className="text-xs font-medium tracking-wide text-text-tertiary uppercase">
          {label}
        </p>
        <p className="mt-1 text-2xl font-semibold tabular-nums text-text-primary">
          {value}
        </p>
        {hint ? (
          <p className="mt-1 text-xs text-text-tertiary">{hint}</p>
        ) : null}
      </CardContent>
    </Card>
  )
}