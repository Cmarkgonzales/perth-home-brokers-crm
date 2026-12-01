'use client'

import { useMemo, useState } from 'react'
import type { Commission } from '@/domain/commissions/commission.types'
import type { Deal } from '@/domain/deals/deal.types'
import type { Invoice } from '@/domain/finance/finance.types'
import type { DealPackageConfig } from '@/domain/packages/package.types'
import { mergeCommissionWithFinance } from '@/domain/commissions/merge-commission-finance'
import { invoiceBalance } from '@/domain/finance/finance-summary'
import { filterFinanceByDeal, getDealFinanceSummary } from '@/domain/finance/finance-deal'
import { MILESTONE_STATUS_LABEL, PAYEE_KIND_LABEL } from '@/domain/finance/finance.constants'
import { useFinanceStore } from '@/components/finance/use-finance-store'
import { DealFinanceSummaryStrip } from '@/components/finance/deal-finance-summary-strip'
import { CreateInvoiceFromTemplateDialog } from '@/components/finance/create-invoice-from-template-dialog'
import { InvoiceDetailSheet } from '@/components/finance/invoice-detail-sheet'
import { InvoiceStatusBadge } from '@/components/finance/invoice-status-badge'
import { formatCurrency } from '@/lib/formatting'
import { Button, ButtonLink } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface DealFinanceWorkspaceProps {
  deal: Deal
  clientName?: string
  packageConfig?: DealPackageConfig
  commission?: Commission
}

export function DealFinanceWorkspace ({
  deal,
  clientName,
  packageConfig,
  commission,
}: DealFinanceWorkspaceProps) {
  const finance = useFinanceStore()
  const summary = useMemo(
    () => getDealFinanceSummary(deal, finance.state, packageConfig),
    [deal, finance.state, packageConfig]
  )
  const scoped = useMemo(
    () => filterFinanceByDeal(deal.id, finance.state),
    [deal.id, finance.state]
  )

  const [paymentDialogInvoiceId, setPaymentDialogInvoiceId] = useState<
    string | null
  >(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Bank transfer')
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false)
  const [detailInvoice, setDetailInvoice] = useState<Invoice | null>(null)

  const paymentInvoice = finance.state.invoices.find(
    (inv) => inv.id === paymentDialogInvoiceId
  )

  const mergedCommission = commission
    ? mergeCommissionWithFinance(commission, finance.state)
    : undefined

  function openPaymentDialog (invoiceId: string) {
    const invoice = finance.state.invoices.find((inv) => inv.id === invoiceId)
    if (!invoice) return
    const balance = invoiceBalance(invoice, finance.state.payments)
    setPaymentAmount(String(balance))
    setPaymentDialogInvoiceId(invoiceId)
  }

  function submitPayment () {
    if (!paymentInvoice) return
    const amount = Number(paymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) return

    const linkedObligation = scoped.obligations.find(
      (o) => o.id === paymentInvoice.obligationId || o.invoiceId === paymentInvoice.id
    )

    const payeeKind =
      paymentInvoice.issuer === 'agency'
        ? 'agency'
        : linkedObligation?.payeeKind ?? 'builder'

    const payeeName =
      paymentInvoice.issuer === 'agency'
        ? 'Perth Home Brokers'
        : paymentInvoice.externalIssuerName

    finance.recordPayment({
      dealId: deal.id,
      invoiceId: paymentInvoice.id,
      amount,
      payeeKind,
      payeeName,
      payerName: clientName ?? 'Customer',
      method: paymentMethod,
    })
    setPaymentDialogInvoiceId(null)
  }

  if (scoped.obligations.length === 0) {
    return (
      <div className="space-y-6">
        <DealFinanceSummaryStrip summary={summary} />
        <Card className="border-border shadow-none">
          <CardContent className="py-10 text-center text-sm text-text-secondary">
            <p className="max-w-md mx-auto">
              No financial obligations recorded for this deal yet. Configure the
              package and agree fees in the package builder to activate the
              financial profile.
            </p>
            <ButtonLink
              href="/packages/builder"
              className="mt-4"
              variant="secondary"
            >
              Open package builder
            </ButtonLink>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <DealFinanceSummaryStrip summary={summary} />

      {scoped.variations.length > 0 ? (
        <Card className="border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Package variation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {scoped.variations.map((variation) => (
              <div key={variation.id}>
                <p className="text-text-primary">{variation.description}</p>
                <p className="text-text-secondary">
                  {formatCurrency(variation.previousPackageTotal)} →{' '}
                  {formatCurrency(variation.revisedPackageTotal)} (effective{' '}
                  {variation.effectiveDate})
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <FinanceSection title="Obligations">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Description</TableHead>
              <TableHead>Payee</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scoped.obligations.map((obligation) => (
              <TableRow key={obligation.id}>
                <TableCell>{obligation.description}</TableCell>
                <TableCell>
                  {PAYEE_KIND_LABEL[obligation.payeeKind]}
                  <span className="block text-xs text-text-tertiary">
                    {obligation.payeeName}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(obligation.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FinanceSection>

      <FinanceSection
        title="Invoices"
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="brand"
              onClick={() => setTemplateDialogOpen(true)}
            >
              Create from template
            </Button>
            {scoped.obligations.some(
              (o) => o.payeeKind === 'agency' && !o.invoiceId
            ) ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const obligation = scoped.obligations.find(
                    (o) => o.payeeKind === 'agency'
                  )
                  if (obligation) finance.issueAgencyInvoice(obligation.id)
                }}
              >
                Issue agency invoice
              </Button>
            ) : null}
          </div>
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {scoped.invoices.map((invoice) => {
              const balance = invoiceBalance(invoice, scoped.payments)
              const label =
                invoice.issuer === 'agency'
                  ? (invoice.invoiceNumber ?? invoice.id)
                  : `${invoice.externalIssuerName}`

              return (
                <TableRow key={invoice.id}>
                  <TableCell>
                    {label}
                    <span className="block text-xs text-text-tertiary">
                      {invoice.issuer === 'agency' ? 'Agency' : 'Third party'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <InvoiceStatusBadge invoice={invoice} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(balance)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetailInvoice(invoice)}
                      >
                        View
                      </Button>
                      {balance > 0 && invoice.status !== 'draft' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openPaymentDialog(invoice.id)}
                        >
                          Record payment
                        </Button>
                      ) : invoice.status === 'draft' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            finance.issueAgencyInvoiceById(invoice.id)
                          }}
                        >
                          Issue
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </FinanceSection>

      <FinanceSection title="Payments">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Payee</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Verification</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {scoped.payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-text-secondary">
                  No payments recorded.
                </TableCell>
              </TableRow>
            ) : (
              scoped.payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{payment.paidAt}</TableCell>
                  <TableCell>
                    {payment.payeeName}
                    <span className="block text-xs text-text-tertiary">
                      {PAYEE_KIND_LABEL[payment.payeeKind]}
                    </span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCurrency(payment.amount)}
                  </TableCell>
                  <TableCell className="capitalize">
                    {payment.verificationStatus}
                  </TableCell>
                  <TableCell className="text-right">
                    {payment.verificationStatus === 'pending' ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => finance.verifyPayment(payment.id)}
                      >
                        Verify
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </FinanceSection>

      <FinanceSection title="Payment milestones">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Milestone</TableHead>
              <TableHead>Payee</TableHead>
              <TableHead className="text-right">Expected</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scoped.milestones.map((milestone) => (
              <TableRow key={milestone.id}>
                <TableCell>{milestone.name}</TableCell>
                <TableCell>{milestone.payeeName}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatCurrency(milestone.expectedAmount)}
                </TableCell>
                <TableCell>
                  <Select
                    className="h-8 w-[10rem]"
                    value={milestone.status}
                    onChange={(event) =>
                      finance.updateMilestoneStatus(
                        milestone.id,
                        event.target.value as typeof milestone.status
                      )
                    }
                  >
                    {Object.entries(MILESTONE_STATUS_LABEL).map(
                      ([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      )
                    )}
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FinanceSection>

      {mergedCommission && scoped.commissionPosition ? (
        <FinanceSection title="Commission position">
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <Stat label="Expected from partner" value={scoped.commissionPosition.expectedAmount} />
            <Stat label="Earned" value={scoped.commissionPosition.earnedAmount} />
            <Stat
              label="Received by agency"
              value={scoped.commissionPosition.receivedFromPartnerAmount}
            />
            <Stat
              label="Payable to broker"
              value={scoped.commissionPosition.payableToBrokerAmount}
            />
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            {!scoped.commissionPosition.triggerSatisfied ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => finance.markCommissionEarned(deal.id)}
              >
                Mark trigger satisfied
              </Button>
            ) : null}
            {scoped.commissionPosition.triggerSatisfied &&
            scoped.commissionPosition.receivedFromPartnerAmount <
              scoped.commissionPosition.expectedAmount ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  finance.recordCommissionReceipt(
                    deal.id,
                    scoped.commissionPosition!.expectedAmount -
                      scoped.commissionPosition!.receivedFromPartnerAmount
                  )
                }
              >
                Record partner payment
              </Button>
            ) : null}
            {scoped.commissionPosition.receivedFromPartnerAmount > 0 &&
            !scoped.commissionPosition.payoutApproved ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => finance.approveBrokerPayout(deal.id)}
              >
                Approve broker payout
              </Button>
            ) : null}
            {scoped.commissionPosition.payoutApproved &&
            scoped.commissionPosition.paidToBrokerAmount <
              scoped.commissionPosition.payableToBrokerAmount ? (
              <Button
                size="sm"
                onClick={() => finance.markBrokerPaid(deal.id)}
              >
                Mark broker paid
              </Button>
            ) : null}
            <ButtonLink
              href={`/commissions?deal=${deal.id}`}
              size="sm"
              variant="ghost"
            >
              Open commissions
            </ButtonLink>
          </div>
          <p className="mt-2 text-xs text-text-tertiary">
            Status: {mergedCommission.status} · Consultant{' '}
            {mergedCommission.consultant}
          </p>
        </FinanceSection>
      ) : null}

      <FinanceSection title="Financial activity">
        <ul className="space-y-2 text-sm">
          {scoped.events.map((event) => (
            <li key={event.id} className="flex justify-between gap-4">
              <span className="text-text-primary">{event.summary}</span>
              <time className="shrink-0 text-text-tertiary">
                {event.occurredAt.slice(0, 10)}
              </time>
            </li>
          ))}
        </ul>
      </FinanceSection>

      <CreateInvoiceFromTemplateDialog
        dealId={deal.id}
        open={templateDialogOpen}
        onOpenChange={setTemplateDialogOpen}
      />

      <InvoiceDetailSheet
        invoice={detailInvoice}
        deal={deal}
        clientName={clientName}
        payments={scoped.payments}
        summary={summary}
        open={detailInvoice !== null}
        onOpenChange={(open) => {
          if (!open) setDetailInvoice(null)
        }}
        onRecordPayment={() => {
          if (detailInvoice) {
            setDetailInvoice(null)
            openPaymentDialog(detailInvoice.id)
          }
        }}
        onIssue={() => {
          if (detailInvoice?.issuer === 'agency') {
            finance.issueAgencyInvoiceById(detailInvoice.id)
            setDetailInvoice(null)
          }
        }}
      />

      <Dialog
        open={paymentDialogInvoiceId !== null}
        onOpenChange={(open) => {
          if (!open) setPaymentDialogInvoiceId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record payment</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <FormField label="Amount" htmlFor="finance-payment-amount">
              <Input
                id="finance-payment-amount"
                type="number"
                min={0}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
              />
            </FormField>
            <FormField label="Method" htmlFor="finance-payment-method">
              <Input
                id="finance-payment-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
            </FormField>
            {paymentInvoice?.issuer === 'third-party' ? (
              <p className="text-xs text-text-tertiary">
                Third-party payments are tracked for the deal only. Agency cash
                will not change until a payment is made to Perth Home Brokers.
              </p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setPaymentDialogInvoiceId(null)}>
              Cancel
            </Button>
            <Button onClick={submitPayment}>Save payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FinanceSection ({
  title,
  children,
  action,
}: {
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <Card className="border-border shadow-none">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

function Stat ({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-surface-muted px-3 py-2">
      <p className="text-xs text-text-tertiary">{label}</p>
      <p className="font-semibold tabular-nums text-text-primary">
        {formatCurrency(value)}
      </p>
    </div>
  )
}