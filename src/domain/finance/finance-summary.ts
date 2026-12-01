import type {
  AgencyInvoice,
  CommissionPosition,
  DealFinancialSummary,
  FinancialHealth,
  Invoice,
  Payment,
  PaymentMilestone,
  FinancialObligation,
} from '@/domain/finance/finance.types'

export function sumPaymentsForInvoice (
  invoiceId: string,
  payments: Payment[],
  options?: { agencyOnly?: boolean; verifiedOnly?: boolean }
): number {
  return payments
    .filter((payment) => {
      if (payment.invoiceId !== invoiceId) return false
      if (options?.agencyOnly && payment.payeeKind !== 'agency') return false
      if (options?.verifiedOnly && payment.verificationStatus !== 'verified') {
        return false
      }
      return true
    })
    .reduce((sum, payment) => sum + payment.amount, 0)
}

export function invoiceBalance (
  invoice: Invoice,
  payments: Payment[]
): number {
  const paid = sumPaymentsForInvoice(invoice.id, payments, {
    agencyOnly: invoice.issuer === 'agency',
    verifiedOnly: invoice.issuer === 'third-party',
  })
  if (invoice.issuer === 'agency') {
    return Math.max(0, invoice.totalIncGst - paid)
  }
  const thirdPartyPaid = sumPaymentsForInvoice(invoice.id, payments, {
    verifiedOnly: true,
  })
  return Math.max(0, invoice.totalIncGst - thirdPartyPaid)
}

export function agencyReceivedTotal (payments: Payment[]): number {
  return payments
    .filter(
      (payment) =>
        payment.payeeKind === 'agency' &&
        payment.verificationStatus !== 'rejected'
    )
    .reduce((sum, payment) => sum + payment.amount, 0)
}

export function agencyReceivedForDeal (
  dealId: string,
  payments: Payment[]
): number {
  return payments
    .filter(
      (payment) =>
        payment.dealId === dealId &&
        payment.payeeKind === 'agency' &&
        payment.verificationStatus !== 'rejected'
    )
    .reduce((sum, payment) => sum + payment.amount, 0)
}

export function computeAgencyRevenue (obligations: FinancialObligation[]): number {
  return obligations
    .filter((obligation) => obligation.payeeKind === 'agency')
    .reduce((sum, obligation) => sum + obligation.amount, 0)
}

export function computeAgencyOutstanding (
  dealId: string,
  invoices: Invoice[],
  payments: Payment[]
): number {
  return invoices
    .filter(
      (invoice): invoice is AgencyInvoice =>
        invoice.dealId === dealId && invoice.issuer === 'agency'
    )
    .reduce((sum, invoice) => sum + invoiceBalance(invoice, payments), 0)
}

export function computeThirdPartyOutstanding (
  dealId: string,
  invoices: Invoice[],
  payments: Payment[]
): number {
  return invoices
    .filter(
      (invoice) => invoice.dealId === dealId && invoice.issuer === 'third-party'
    )
    .reduce((sum, invoice) => sum + invoiceBalance(invoice, payments), 0)
}

export function deriveAgencyInvoiceStatus (
  invoice: AgencyInvoice,
  payments: Payment[],
  referenceDate: string
): AgencyInvoice['status'] {
  if (invoice.status === 'draft') return 'draft'
  const balance = invoiceBalance(invoice, payments)
  if (balance <= 0) return 'paid'
  const paid = sumPaymentsForInvoice(invoice.id, payments, { agencyOnly: true })
  if (paid > 0) {
    if (invoice.dueDate && invoice.dueDate < referenceDate) return 'overdue'
    return 'partially_paid'
  }
  if (invoice.dueDate && invoice.dueDate < referenceDate) return 'overdue'
  return 'issued'
}

export function computeFinancialHealth (input: {
  agencyOutstanding: number
  thirdPartyOutstanding: number
  hasDisputedInvoice: boolean
  milestones: PaymentMilestone[]
  agencyRevenue: number
  agencyReceived: number
  referenceDate: string
}): FinancialHealth {
  const {
    agencyOutstanding,
    hasDisputedInvoice,
    milestones,
    agencyRevenue,
    agencyReceived,
    referenceDate,
  } = input

  if (hasDisputedInvoice) return 'disputed'

  const overdueMilestone = milestones.some(
    (milestone) =>
      milestone.status === 'due' ||
      (milestone.dueDate &&
        milestone.dueDate < referenceDate &&
        milestone.status !== 'paid' &&
        milestone.status !== 'waived')
  )

  const overdueAgency = agencyOutstanding > 0 && overdueMilestone

  if (
    agencyRevenue > 0 &&
    agencyOutstanding === 0 &&
    milestones.every(
      (m) => m.status === 'paid' || m.status === 'waived'
    )
  ) {
    return 'complete'
  }

  if (overdueAgency || (agencyOutstanding > 0 && overdueMilestone)) {
    return 'overdue'
  }

  const upcoming = milestones.some(
    (m) =>
      m.status === 'upcoming' &&
      m.dueDate &&
      m.dueDate <= referenceDate
  )

  if (agencyOutstanding > 0 || upcoming) return 'attention'

  if (agencyRevenue > 0 && agencyReceived >= agencyRevenue) return 'healthy'

  return 'healthy'
}

export function buildDealFinancialSummary (input: {
  dealId: string
  packageValue: number
  obligations: FinancialObligation[]
  invoices: Invoice[]
  payments: Payment[]
  milestones: PaymentMilestone[]
  referenceDate: string
}): DealFinancialSummary {
  const dealObligations = input.obligations.filter(
    (o) => o.dealId === input.dealId
  )
  const dealInvoices = input.invoices.filter((i) => i.dealId === input.dealId)
  const dealPayments = input.payments.filter((p) => p.dealId === input.dealId)
  const dealMilestones = input.milestones.filter(
    (m) => m.dealId === input.dealId
  )

  const agencyRevenue = computeAgencyRevenue(dealObligations)
  const agencyReceived = agencyReceivedForDeal(input.dealId, dealPayments)
  const agencyOutstanding = computeAgencyOutstanding(
    input.dealId,
    dealInvoices,
    dealPayments
  )
  const thirdPartyOutstanding = computeThirdPartyOutstanding(
    input.dealId,
    dealInvoices,
    dealPayments
  )

  const hasDisputedInvoice = dealInvoices.some(
    (invoice) =>
      invoice.issuer === 'third-party' && invoice.status === 'disputed'
  )

  const health = computeFinancialHealth({
    agencyOutstanding,
    thirdPartyOutstanding,
    hasDisputedInvoice,
    milestones: dealMilestones,
    agencyRevenue,
    agencyReceived,
    referenceDate: input.referenceDate,
  })

  return {
    dealId: input.dealId,
    packageValue: input.packageValue,
    agencyRevenue,
    agencyReceived,
    agencyOutstanding,
    thirdPartyOutstanding,
    health,
  }
}

export function totalAgencyReceivables (
  invoices: Invoice[],
  payments: Payment[]
): number {
  return invoices
    .filter((invoice): invoice is AgencyInvoice => invoice.issuer === 'agency')
    .filter((invoice) => invoice.status !== 'draft' && invoice.status !== 'paid')
    .reduce((sum, invoice) => sum + invoiceBalance(invoice, payments), 0)
}

export function commissionStillExpected (
  positions: CommissionPosition[]
): number {
  return positions.reduce(
    (sum, position) =>
      sum + Math.max(0, position.expectedAmount - position.receivedFromPartnerAmount),
    0
  )
}

export function brokerPayoutsOutstanding (
  positions: CommissionPosition[]
): number {
  return positions.reduce(
    (sum, position) =>
      sum +
      Math.max(
        0,
        position.payableToBrokerAmount - position.paidToBrokerAmount
      ),
    0
  )
}