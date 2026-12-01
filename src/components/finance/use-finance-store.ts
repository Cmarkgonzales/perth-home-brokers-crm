'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { GST_RATE, AGENCY_INVOICE_PREFIX } from '@/domain/finance/finance.constants'
import { applyInvoiceStatuses } from '@/domain/finance/finance-invoice-status'
import type {
  AgencyInvoice,
  FinancialEvent,
  FinancialObligation,
  FinanceWorkspaceState,
  Invoice,
  Payment,
  PaymentMilestone,
  ThirdPartyInvoice,
} from '@/domain/finance/finance.types'
import type { InvoiceTemplate } from '@/domain/finance/invoice-template.types'
import {
  calculateInvoiceAmounts,
  dueDateFromTemplate,
  mergeInvoiceTemplates,
} from '@/domain/finance/invoice-template-utils'
import {
  demoCatalogInvoiceTemplates,
  getCatalogInvoiceTemplateById,
} from '@/data/demo/invoice-templates'
import {
  demoFinanceWorkspace,
  getSeedFinanceWorkspace,
} from '@/data/demo/finance'
import { DEMO_TODAY } from '@/lib/constants'

const STORAGE_KEY = 'phb-finance-workspace'
const CHANGE_EVENT = 'phb-finance-workspace-changed'

function isFinanceWorkspaceState (
  value: unknown
): value is FinanceWorkspaceState {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    Array.isArray(record.obligations) &&
    Array.isArray(record.invoices) &&
    Array.isArray(record.payments) &&
    Array.isArray(record.milestones) &&
    Array.isArray(record.variations) &&
    Array.isArray(record.commissionPositions) &&
    Array.isArray(record.events) &&
    typeof record.nextAgencyInvoiceSeq === 'number'
  )
}

function normalizeWorkspace (
  state: FinanceWorkspaceState
): FinanceWorkspaceState {
  return {
    ...state,
    invoiceTemplates: state.invoiceTemplates ?? [],
  }
}

function parseWorkspace (raw: string | null): FinanceWorkspaceState {
  if (!raw) return getSeedFinanceWorkspace()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isFinanceWorkspaceState(parsed)) return getSeedFinanceWorkspace()
    return normalizeWorkspace(parsed)
  } catch {
    return getSeedFinanceWorkspace()
  }
}

let cachedRaw: string | null | undefined
let cachedState: FinanceWorkspaceState = getSeedFinanceWorkspace()

function getFinanceSnapshot (): FinanceWorkspaceState {
  if (typeof window === 'undefined') return getSeedFinanceWorkspace()
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === cachedRaw) return cachedState
  cachedRaw = raw
  cachedState = parseWorkspace(raw)
  return cachedState
}

function subscribeToFinance (onStoreChange: () => void) {
  if (typeof window === 'undefined') {
    return () => {}
  }
  window.addEventListener('storage', onStoreChange)
  window.addEventListener(CHANGE_EVENT, onStoreChange)
  return () => {
    window.removeEventListener('storage', onStoreChange)
    window.removeEventListener(CHANGE_EVENT, onStoreChange)
  }
}

function persistFinance (state: FinanceWorkspaceState) {
  const withStatuses = {
    ...state,
    invoices: applyInvoiceStatuses(
      state.invoices,
      state.payments,
      DEMO_TODAY
    ),
  }
  const raw = JSON.stringify(withStatuses)
  localStorage.setItem(STORAGE_KEY, raw)
  cachedRaw = raw
  cachedState = withStatuses
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function createEventId (): string {
  return `ev-${crypto.randomUUID()}`
}

function appendEvent (
  state: FinanceWorkspaceState,
  event: Omit<FinancialEvent, 'id'>
): FinanceWorkspaceState {
  return {
    ...state,
    events: [
      {
        id: createEventId(),
        ...event,
      },
      ...state.events,
    ],
  }
}

function formatAgencyInvoiceNumber (seq: number): string {
  return `${AGENCY_INVOICE_PREFIX}-${String(seq).padStart(4, '0')}`
}

export function getFinanceWorkspaceSnapshot (): FinanceWorkspaceState {
  return getFinanceSnapshot()
}

export function useFinanceStore () {
  const state = useSyncExternalStore(
    subscribeToFinance,
    getFinanceSnapshot,
    (): FinanceWorkspaceState => demoFinanceWorkspace
  )

  const refreshStatuses = useCallback((base: FinanceWorkspaceState) => {
    return {
      ...base,
      invoices: applyInvoiceStatuses(base.invoices, base.payments, DEMO_TODAY),
    }
  }, [])

  const issueAgencyInvoice = useCallback((obligationId: string) => {
    const current = getFinanceSnapshot()
    const obligation = current.obligations.find((o) => o.id === obligationId)
    if (!obligation || obligation.payeeKind !== 'agency') return

    const existing = current.invoices.find(
      (inv) =>
        inv.issuer === 'agency' &&
        inv.obligationId === obligationId &&
        inv.status !== 'draft'
    )
    if (existing) return

    const draft = current.invoices.find(
      (inv) =>
        inv.issuer === 'agency' &&
        inv.obligationId === obligationId &&
        inv.status === 'draft'
    )

    const exGst = Math.round((obligation.amount / (1 + GST_RATE)) * 100) / 100
    const gst = Math.round((obligation.amount - exGst) * 100) / 100
    const seq = current.nextAgencyInvoiceSeq
    const invoiceNumber = formatAgencyInvoiceNumber(seq)

    let nextInvoices: Invoice[]
    if (draft) {
      nextInvoices = current.invoices.map((inv) => {
        if (inv.id !== draft.id || inv.issuer !== 'agency') return inv
        return {
          ...inv,
          status: 'issued' as const,
          invoiceNumber,
          issuedAt: DEMO_TODAY,
        }
      })
    } else {
      const created: AgencyInvoice = {
        id: `inv-${crypto.randomUUID()}`,
        dealId: obligation.dealId,
        obligationId,
        issuer: 'agency',
        status: 'issued',
        lineItems: [
          {
            description: obligation.description,
            quantity: 1,
            unitPriceExGst: exGst,
          },
        ],
        totalIncGst: obligation.amount,
        gstAmount: gst,
        dueDate: obligation.dueDate,
        invoiceNumber,
        issuedAt: DEMO_TODAY,
      }
      nextInvoices = [...current.invoices, created]
    }

    const nextObligations = current.obligations.map((o) =>
      o.id === obligationId
        ? {
            ...o,
            invoiceId:
              draft?.id ??
              nextInvoices.find((i) => i.obligationId === obligationId)?.id,
          }
        : o
    )

    const next = appendEvent(
      {
        ...current,
        obligations: nextObligations,
        invoices: nextInvoices,
        nextAgencyInvoiceSeq: seq + 1,
      },
      {
        dealId: obligation.dealId,
        kind: 'invoice_issued',
        summary: `Agency invoice ${invoiceNumber} issued`,
        occurredAt: new Date().toISOString(),
      }
    )
    persistFinance(refreshStatuses(next))
  }, [refreshStatuses])

  const captureThirdPartyInvoice = useCallback(
    (input: {
      dealId: string
      obligationId?: string
      externalIssuerName: string
      description: string
      amount: number
      dueDate?: string
      evidenceNote?: string
    }) => {
      const current = getFinanceSnapshot()
      const captured: ThirdPartyInvoice = {
        id: `inv-tp-${crypto.randomUUID()}`,
        dealId: input.dealId,
        obligationId: input.obligationId,
        issuer: 'third-party',
        status: 'captured',
        externalIssuerName: input.externalIssuerName,
        lineItems: [
          {
            description: input.description,
            quantity: 1,
            unitPriceExGst: input.amount,
          },
        ],
        totalIncGst: input.amount,
        gstAmount: 0,
        dueDate: input.dueDate,
        evidenceNote: input.evidenceNote,
      }

      const withInvoice = {
        ...current,
        invoices: [...current.invoices, captured],
        obligations: input.obligationId
          ? current.obligations.map((o) =>
              o.id === input.obligationId
                ? { ...o, invoiceId: captured.id }
                : o
            )
          : current.obligations,
      }

      const next = appendEvent(withInvoice, {
        dealId: input.dealId,
        kind: 'invoice_captured',
        summary: `Third-party invoice captured from ${input.externalIssuerName}`,
        occurredAt: new Date().toISOString(),
      })
      persistFinance(refreshStatuses(next))
    },
    [refreshStatuses]
  )

  const recordPayment = useCallback(
    (input: {
      dealId: string
      invoiceId: string
      amount: number
      payeeKind: Payment['payeeKind']
      payeeName: string
      payerName: string
      method: string
      evidenceNote?: string
    }) => {
      const current = getFinanceSnapshot()
      const verificationStatus: Payment['verificationStatus'] =
        input.payeeKind === 'agency' ? 'verified' : 'pending'

      const payment: Payment = {
        id: `pay-${crypto.randomUUID()}`,
        dealId: input.dealId,
        invoiceId: input.invoiceId,
        amount: input.amount,
        payeeKind: input.payeeKind,
        payeeName: input.payeeName,
        payerName: input.payerName,
        paidAt: DEMO_TODAY,
        method: input.method,
        verificationStatus,
        evidenceNote: input.evidenceNote,
      }

      const next = appendEvent(
        { ...current, payments: [...current.payments, payment] },
        {
          dealId: input.dealId,
          kind: 'payment_recorded',
          summary: `Payment $${input.amount.toLocaleString()} recorded (${input.payeeName})`,
          occurredAt: new Date().toISOString(),
        }
      )
      persistFinance(refreshStatuses(next))
    },
    [refreshStatuses]
  )

  const verifyPayment = useCallback((paymentId: string) => {
    const current = getFinanceSnapshot()
    const payment = current.payments.find((p) => p.id === paymentId)
    if (!payment || payment.verificationStatus === 'verified') return

    const nextPayments = current.payments.map((p) =>
      p.id === paymentId ? { ...p, verificationStatus: 'verified' as const } : p
    )

    const next = appendEvent(
      { ...current, payments: nextPayments },
      {
        dealId: payment.dealId,
        kind: 'payment_verified',
        summary: `Payment evidence verified for ${payment.payeeName}`,
        occurredAt: new Date().toISOString(),
      }
    )
    persistFinance(refreshStatuses(next))
  }, [refreshStatuses])

  const updateMilestoneStatus = useCallback(
    (milestoneId: string, status: PaymentMilestone['status']) => {
      const current = getFinanceSnapshot()
      const milestone = current.milestones.find((m) => m.id === milestoneId)
      if (!milestone) return

      const next = appendEvent(
        {
          ...current,
          milestones: current.milestones.map((m) =>
            m.id === milestoneId ? { ...m, status } : m
          ),
        },
        {
          dealId: milestone.dealId,
          kind: 'milestone_updated',
          summary: `Milestone "${milestone.name}" marked ${status}`,
          occurredAt: new Date().toISOString(),
        }
      )
      persistFinance(next)
    },
    []
  )

  const markCommissionEarned = useCallback((dealId: string) => {
    const current = getFinanceSnapshot()
    const position = current.commissionPositions.find(
      (p) => p.dealId === dealId
    )
    if (!position || position.triggerSatisfied) return

    const nextPositions = current.commissionPositions.map((p) =>
      p.dealId === dealId
        ? {
            ...p,
            triggerSatisfied: true,
            earnedAmount: p.expectedAmount,
            payableToBrokerAmount: Math.round(p.expectedAmount * 0.7),
          }
        : p
    )

    const next = appendEvent(
      { ...current, commissionPositions: nextPositions },
      {
        dealId,
        kind: 'commission_earned',
        summary: 'Commission earning conditions satisfied',
        occurredAt: new Date().toISOString(),
      }
    )
    persistFinance(next)
  }, [])

  const recordCommissionReceipt = useCallback(
    (dealId: string, amount: number) => {
      const current = getFinanceSnapshot()
      const position = current.commissionPositions.find(
        (p) => p.dealId === dealId
      )
      if (!position) return

      const nextPositions = current.commissionPositions.map((p) =>
        p.dealId === dealId
          ? {
              ...p,
              receivedFromPartnerAmount:
                p.receivedFromPartnerAmount + amount,
            }
          : p
      )

      const next = appendEvent(
        { ...current, commissionPositions: nextPositions },
        {
          dealId,
          kind: 'commission_received',
          summary: `Commission receipt $${amount.toLocaleString()} from partner`,
          occurredAt: new Date().toISOString(),
        }
      )
      persistFinance(next)
    },
    []
  )

  const approveBrokerPayout = useCallback((dealId: string) => {
    const current = getFinanceSnapshot()
    const position = current.commissionPositions.find(
      (p) => p.dealId === dealId
    )
    if (!position || !position.triggerSatisfied) return

    const nextPositions = current.commissionPositions.map((p) =>
      p.dealId === dealId ? { ...p, payoutApproved: true } : p
    )

    const next = appendEvent(
      { ...current, commissionPositions: nextPositions },
      {
        dealId,
        kind: 'broker_payout_approved',
        summary: 'Broker commission payout approved',
        occurredAt: new Date().toISOString(),
      }
    )
    persistFinance(next)
  }, [])

  const markBrokerPaid = useCallback((dealId: string) => {
    const current = getFinanceSnapshot()
    const position = current.commissionPositions.find(
      (p) => p.dealId === dealId
    )
    if (!position || !position.payoutApproved) return

    const nextPositions = current.commissionPositions.map((p) =>
      p.dealId === dealId
        ? {
            ...p,
            paidToBrokerAmount: p.payableToBrokerAmount,
          }
        : p
    )

    const next = appendEvent(
      { ...current, commissionPositions: nextPositions },
      {
        dealId,
        kind: 'broker_paid',
        summary: 'Broker commission paid',
        occurredAt: new Date().toISOString(),
      }
    )
    persistFinance(next)
  }, [])

  const listInvoiceTemplates = useCallback((): InvoiceTemplate[] => {
    return mergeInvoiceTemplates(
      demoCatalogInvoiceTemplates,
      getFinanceSnapshot().invoiceTemplates
    )
  }, [])

  const getInvoiceTemplate = useCallback(
    (templateId: string): InvoiceTemplate | undefined => {
      const custom = getFinanceSnapshot().invoiceTemplates.find(
        (template) => template.id === templateId
      )
      return custom ?? getCatalogInvoiceTemplateById(templateId)
    },
    []
  )

  const upsertCustomInvoiceTemplate = useCallback(
    (template: InvoiceTemplate) => {
      const current = getFinanceSnapshot()
      const withOrigin: InvoiceTemplate = {
        ...template,
        origin: 'custom',
      }
      const exists = current.invoiceTemplates.some(
        (item) => item.id === template.id
      )
      const invoiceTemplates = exists
        ? current.invoiceTemplates.map((item) =>
            item.id === template.id ? withOrigin : item
          )
        : [...current.invoiceTemplates, withOrigin]

      persistFinance({ ...current, invoiceTemplates })
    },
    []
  )

  const archiveCustomInvoiceTemplate = useCallback((templateId: string) => {
    const current = getFinanceSnapshot()
    persistFinance({
      ...current,
      invoiceTemplates: current.invoiceTemplates.map((template) =>
        template.id === templateId ? { ...template, archived: true } : template
      ),
    })
  }, [])

  const createAgencyDraftFromTemplate = useCallback(
    (dealId: string, templateId: string) => {
      const current = getFinanceSnapshot()
      const template = getInvoiceTemplate(templateId)
      if (!template) return

      const amounts = calculateInvoiceAmounts(template.lineItems)
      const obligationId = `obl-${crypto.randomUUID()}`
      const invoiceId = `inv-${crypto.randomUUID()}`
      const dueDate = dueDateFromTemplate(template, DEMO_TODAY)

      const obligation: FinancialObligation = {
        id: obligationId,
        dealId,
        description: template.name,
        amount: amounts.totalIncGst,
        payeeKind: 'agency',
        payeeName: 'Perth Home Brokers',
        dueDate,
        invoiceId,
      }

      const draft: AgencyInvoice = {
        id: invoiceId,
        dealId,
        obligationId,
        issuer: 'agency',
        status: 'draft',
        lineItems: template.lineItems.map((line) => ({ ...line })),
        totalIncGst: amounts.totalIncGst,
        gstAmount: amounts.gstAmount,
        dueDate,
        paymentTermsNote: template.paymentTermsNote,
        notes: template.description,
        templateId: template.id,
        templateName: template.name,
      }

      const next = appendEvent(
        {
          ...current,
          obligations: [...current.obligations, obligation],
          invoices: [...current.invoices, draft],
        },
        {
          dealId,
          kind: 'obligation_created',
          summary: `Draft invoice from template: ${template.name}`,
          occurredAt: new Date().toISOString(),
        }
      )
      persistFinance(refreshStatuses(next))
    },
    [getInvoiceTemplate, refreshStatuses]
  )

  const issueAgencyInvoiceById = useCallback(
    (invoiceId: string) => {
      const current = getFinanceSnapshot()
      const invoice = current.invoices.find(
        (item): item is AgencyInvoice =>
          item.id === invoiceId && item.issuer === 'agency'
      )
      if (!invoice?.obligationId) return
      issueAgencyInvoice(invoice.obligationId)
    },
    [issueAgencyInvoice]
  )

  const createAgencyObligation = useCallback(
    (obligation: Omit<FinancialObligation, 'id'>) => {
      const current = getFinanceSnapshot()
      const created: FinancialObligation = {
        ...obligation,
        id: `obl-${crypto.randomUUID()}`,
      }
      const next = appendEvent(
        {
          ...current,
          obligations: [...current.obligations, created],
        },
        {
          dealId: obligation.dealId,
          kind: 'obligation_created',
          summary: `Agency obligation: ${obligation.description}`,
          occurredAt: new Date().toISOString(),
        }
      )
      persistFinance(next)
    },
    []
  )

  return {
    state,
    issueAgencyInvoice,
    issueAgencyInvoiceById,
    captureThirdPartyInvoice,
    recordPayment,
    verifyPayment,
    updateMilestoneStatus,
    markCommissionEarned,
    recordCommissionReceipt,
    approveBrokerPayout,
    markBrokerPaid,
    createAgencyObligation,
    listInvoiceTemplates,
    getInvoiceTemplate,
    upsertCustomInvoiceTemplate,
    archiveCustomInvoiceTemplate,
    createAgencyDraftFromTemplate,
  }
}

export function createCustomInvoiceTemplateId (): string {
  return `inv-tpl-custom-${crypto.randomUUID()}`
}