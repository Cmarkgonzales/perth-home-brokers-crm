import type {
  AgencyInvoiceStatus,
  FinancialHealth,
  MilestoneStatus,
  PaymentVerificationStatus,
  ThirdPartyInvoiceStatus,
} from '@/domain/finance/finance.types'

export const GST_RATE = 0.1

export const AGENCY_INVOICE_PREFIX = 'PHB-INV'

export const AGENCY_INVOICE_STATUS_LABEL: Record<AgencyInvoiceStatus, string> = {
  draft: 'Draft',
  issued: 'Issued',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  overdue: 'Overdue',
}

export const THIRD_PARTY_INVOICE_STATUS_LABEL: Record<
  ThirdPartyInvoiceStatus,
  string
> = {
  captured: 'Captured',
  awaiting_payment: 'Awaiting payment',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  disputed: 'Disputed',
}

export const AGENCY_INVOICE_STATUS_CLASS: Record<AgencyInvoiceStatus, string> = {
  draft: 'bg-surface-strong text-text-secondary',
  issued: 'bg-info/10 text-info',
  partially_paid: 'bg-warning/10 text-warning',
  paid: 'bg-success/10 text-success',
  overdue: 'bg-danger/10 text-danger',
}

export const THIRD_PARTY_INVOICE_STATUS_CLASS: Record<
  ThirdPartyInvoiceStatus,
  string
> = {
  captured: 'bg-surface-strong text-text-secondary',
  awaiting_payment: 'bg-warning/10 text-warning',
  partially_paid: 'bg-warning/10 text-warning',
  paid: 'bg-success/10 text-success',
  disputed: 'bg-danger/10 text-danger',
}

export const PAYEE_KIND_LABEL = {
  agency: 'Perth Home Brokers',
  builder: 'Builder',
  'land-developer': 'Land developer',
  broker: 'Broker',
} as const

export const MILESTONE_STATUS_LABEL: Record<MilestoneStatus, string> = {
  upcoming: 'Upcoming',
  due: 'Due',
  paid: 'Paid',
  disputed: 'Disputed',
  waived: 'Waived',
}

export const FINANCIAL_HEALTH_LABEL: Record<FinancialHealth, string> = {
  healthy: 'Healthy',
  attention: 'Attention required',
  overdue: 'Overdue',
  disputed: 'Disputed',
  complete: 'Financially complete',
}

export const PAYMENT_VERIFICATION_LABEL: Record<
  PaymentVerificationStatus,
  string
> = {
  pending: 'Pending verification',
  verified: 'Verified',
  rejected: 'Rejected',
}