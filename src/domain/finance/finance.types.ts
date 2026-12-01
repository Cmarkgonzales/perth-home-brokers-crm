import type { InvoiceTemplate } from '@/domain/finance/invoice-template.types'

export type PayeeKind = 'agency' | 'builder' | 'land-developer' | 'broker'

export type AgencyInvoiceStatus =
  | 'draft'
  | 'issued'
  | 'partially_paid'
  | 'paid'
  | 'overdue'

export type ThirdPartyInvoiceStatus =
  | 'captured'
  | 'awaiting_payment'
  | 'partially_paid'
  | 'paid'
  | 'disputed'

export type PaymentVerificationStatus = 'pending' | 'verified' | 'rejected'

export type MilestoneStatus =
  | 'upcoming'
  | 'due'
  | 'paid'
  | 'disputed'
  | 'waived'

export type FinancialHealth =
  | 'healthy'
  | 'attention'
  | 'overdue'
  | 'disputed'
  | 'complete'

export type FinancialEventKind =
  | 'obligation_created'
  | 'invoice_issued'
  | 'invoice_captured'
  | 'payment_recorded'
  | 'payment_verified'
  | 'milestone_updated'
  | 'variation_recorded'
  | 'commission_earned'
  | 'commission_received'
  | 'broker_payout_approved'
  | 'broker_paid'

export interface FinancialObligation {
  id: string
  dealId: string
  description: string
  amount: number
  payeeKind: PayeeKind
  payeeName: string
  dueDate?: string
  invoiceId?: string
}

export interface InvoiceLineItem {
  description: string
  quantity: number
  unitPriceExGst: number
}

interface InvoiceBase {
  id: string
  dealId: string
  obligationId?: string
  lineItems: InvoiceLineItem[]
  /** Total including GST */
  totalIncGst: number
  gstAmount: number
  dueDate?: string
  invoiceNumber?: string
  /** Set when the invoice is issued; drafts omit this until issue */
  issuedAt?: string
  paymentTermsNote?: string
  /** Customer-facing or internal notes shown on the invoice */
  notes?: string
}

export interface AgencyInvoice extends InvoiceBase {
  issuer: 'agency'
  status: AgencyInvoiceStatus
  templateId?: string
  templateName?: string
}

export interface ThirdPartyInvoice extends InvoiceBase {
  issuer: 'third-party'
  status: ThirdPartyInvoiceStatus
  externalIssuerName: string
  evidenceNote?: string
}

export type Invoice = AgencyInvoice | ThirdPartyInvoice

export interface Payment {
  id: string
  dealId: string
  invoiceId: string
  amount: number
  payeeKind: PayeeKind
  payeeName: string
  payerName: string
  paidAt: string
  method: string
  verificationStatus: PaymentVerificationStatus
  evidenceNote?: string
  externalReference?: string
}

export interface PaymentMilestone {
  id: string
  dealId: string
  name: string
  payeeKind: PayeeKind
  payeeName: string
  expectedAmount: number
  dueDate?: string
  status: MilestoneStatus
}

export interface PackageVariation {
  id: string
  dealId: string
  description: string
  previousPackageTotal: number
  revisedPackageTotal: number
  effectiveDate: string
  approvedBy?: string
}

export interface CommissionPosition {
  dealId: string
  commissionId: string
  expectedAmount: number
  earnedAmount: number
  receivedFromPartnerAmount: number
  payableToBrokerAmount: number
  paidToBrokerAmount: number
  triggerSatisfied: boolean
  payoutApproved: boolean
}

export interface FinancialEvent {
  id: string
  dealId: string
  kind: FinancialEventKind
  summary: string
  occurredAt: string
}

export interface DealFinancialSummary {
  dealId: string
  packageValue: number
  agencyRevenue: number
  agencyReceived: number
  agencyOutstanding: number
  thirdPartyOutstanding: number
  health: FinancialHealth
}

export interface FinanceWorkspaceState {
  obligations: FinancialObligation[]
  invoices: Invoice[]
  payments: Payment[]
  milestones: PaymentMilestone[]
  variations: PackageVariation[]
  commissionPositions: CommissionPosition[]
  events: FinancialEvent[]
  /** Custom invoice templates (catalog lives in demo data) */
  invoiceTemplates: InvoiceTemplate[]
  nextAgencyInvoiceSeq: number
}