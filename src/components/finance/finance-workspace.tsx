'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { LayoutTemplate } from 'lucide-react'
import type { Deal } from '@/domain/deals/deal.types'
import { invoiceBalance, totalAgencyReceivables, commissionStillExpected, brokerPayoutsOutstanding } from '@/domain/finance/finance-summary'
import { AGENCY_INVOICE_STATUS_LABEL, PAYEE_KIND_LABEL } from '@/domain/finance/finance.constants'
import { useFinanceStore } from '@/components/finance/use-finance-store'
import { formatCurrency } from '@/lib/formatting'
import { InvoiceStatusBadge } from '@/components/finance/invoice-status-badge'
import { ButtonLink } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface FinanceWorkspaceProps {
  deals: Deal[]
}

export function FinanceWorkspace ({ deals }: FinanceWorkspaceProps) {
  const { state } = useFinanceStore()
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [kindFilter, setKindFilter] = useState<'all' | 'agency' | 'third-party'>(
    'all'
  )

  const owners = useMemo(() => {
    const set = new Set(deals.map((deal) => deal.owner))
    return [...set].sort()
  }, [deals])

  const dealById = useMemo(() => {
    return new Map(deals.map((deal) => [deal.id, deal]))
  }, [deals])

  const agencyInvoices = useMemo(() => {
    return state.invoices
      .filter((invoice) => invoice.issuer === 'agency')
      .filter((invoice) => invoice.status !== 'draft' && invoice.status !== 'paid')
      .filter((invoice) => {
        if (ownerFilter === 'all') return true
        return dealById.get(invoice.dealId)?.owner === ownerFilter
      })
      .filter(() => kindFilter === 'all' || kindFilter === 'agency')
  }, [state.invoices, ownerFilter, kindFilter, dealById])

  const thirdPartyInvoices = useMemo(() => {
    return state.invoices
      .filter((invoice) => invoice.issuer === 'third-party')
      .filter((invoice) => invoiceBalance(invoice, state.payments) > 0)
      .filter((invoice) => {
        if (ownerFilter === 'all') return true
        return dealById.get(invoice.dealId)?.owner === ownerFilter
      })
      .filter(() => kindFilter === 'all' || kindFilter === 'third-party')
  }, [state.invoices, state.payments, ownerFilter, kindFilter, dealById])

  const milestones = useMemo(() => {
    return state.milestones
      .filter((m) => m.status === 'upcoming' || m.status === 'due')
      .filter((m) => {
        if (ownerFilter === 'all') return true
        return dealById.get(m.dealId)?.owner === ownerFilter
      })
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
  }, [state.milestones, ownerFilter, dealById])

  const agencyDrafts = useMemo(() => {
    return state.invoices
      .filter(
        (inv) =>
          inv.issuer === 'agency' &&
          inv.status === 'draft'
      )
      .filter((invoice) => {
        if (ownerFilter === 'all') return true
        return dealById.get(invoice.dealId)?.owner === ownerFilter
      })
  }, [state.invoices, ownerFilter, dealById])

  const totalReceivables = totalAgencyReceivables(
    state.invoices,
    state.payments
  )
  const expectedCommission = commissionStillExpected(state.commissionPositions)
  const brokerDue = brokerPayoutsOutstanding(state.commissionPositions)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Agency receivables"
          value={formatCurrency(totalReceivables)}
          hint="Unpaid agency invoices"
        />
        <MetricCard
          label="Commission expected"
          value={formatCurrency(expectedCommission)}
          hint="From builders and partners"
        />
        <MetricCard
          label="Broker payouts due"
          value={formatCurrency(brokerDue)}
          hint="Approved and not yet paid"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-3">
          <Select
            className="h-8 w-40"
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            aria-label="Filter by broker"
          >
            <option value="all">All brokers</option>
            {owners.map((owner) => (
              <option key={owner} value={owner}>
                {owner}
              </option>
            ))}
          </Select>
          <Select
            className="h-8 w-44"
            value={kindFilter}
            onChange={(e) =>
              setKindFilter(e.target.value as typeof kindFilter)
            }
            aria-label="Filter by invoice type"
          >
            <option value="all">All invoice types</option>
            <option value="agency">Agency only</option>
            <option value="third-party">Third party only</option>
          </Select>
        </div>
        <ButtonLink
          href="/finance/templates"
          variant="outline"
          className="h-8 shrink-0 border-phb-yellow/40 bg-phb-yellow/15 text-text-primary shadow-none hover:border-phb-yellow/55 hover:bg-phb-yellow/25"
        >
          <LayoutTemplate className="size-3.5 text-phb-yellow-dark" aria-hidden />
          Invoice templates
        </ButtonLink>
      </div>

      {agencyDrafts.length > 0 ? (
        <Card className="border-phb-yellow/30 bg-[#FFFCF0] shadow-none">
          <CardContent className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-text-primary">
              <span className="font-semibold tabular-nums">
                {agencyDrafts.length}
              </span>{' '}
              agency invoice draft{agencyDrafts.length === 1 ? '' : 's'} ready to
              issue from templates.
            </p>
            <ButtonLink href="/finance/templates" variant="brand" size="sm">
              Review in templates
            </ButtonLink>
          </CardContent>
        </Card>
      ) : null}

      <Section title="Agency receivables">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deal</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {agencyInvoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-text-secondary">
                  No outstanding agency invoices.
                </TableCell>
              </TableRow>
            ) : (
              agencyInvoices.map((invoice) => {
                const deal = dealById.get(invoice.dealId)
                const balance = invoiceBalance(invoice, state.payments)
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
                    <TableCell>{invoice.invoiceNumber ?? invoice.id}</TableCell>
                    <TableCell>
                      <InvoiceStatusBadge invoice={invoice} />
                      <span className="sr-only">
                        {invoice.issuer === 'agency'
                          ? AGENCY_INVOICE_STATUS_LABEL[invoice.status]
                          : ''}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(balance)}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Section>

      <Section
        title="Third-party obligations"
        description="Customer payments to builders and developers. These amounts are not agency cash."
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deal</TableHead>
              <TableHead>Issuer</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {thirdPartyInvoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-text-secondary">
                  No open third-party obligations.
                </TableCell>
              </TableRow>
            ) : (
              thirdPartyInvoices.map((invoice) => {
                const deal = dealById.get(invoice.dealId)
                const balance = invoiceBalance(invoice, state.payments)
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
                      {invoice.externalIssuerName}
                      <span className="block text-xs text-text-tertiary">
                        {PAYEE_KIND_LABEL.builder}
                      </span>
                    </TableCell>
                    <TableCell>
                      <InvoiceStatusBadge invoice={invoice} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(balance)}
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </Section>

      <Section title="Upcoming milestones">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deal</TableHead>
              <TableHead>Milestone</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {milestones.map((milestone) => {
              const deal = dealById.get(milestone.dealId)
              return (
                <TableRow key={milestone.id}>
                  <TableCell>
                    <Link
                      href={`/deals/${milestone.dealId}/finance`}
                      className="hover:underline"
                    >
                      {deal?.name ?? milestone.dealId}
                    </Link>
                  </TableCell>
                  <TableCell>{milestone.name}</TableCell>
                  <TableCell>{milestone.dueDate ?? '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(milestone.expectedAmount)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Section>
    </div>
  )
}

function Section ({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card className="border-border shadow-none">
      <CardHeader>
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description ? (
          <p className="text-sm text-text-secondary">{description}</p>
        ) : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function MetricCard ({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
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
        <p className="mt-1 text-xs text-text-tertiary">{hint}</p>
      </CardContent>
    </Card>
  )
}