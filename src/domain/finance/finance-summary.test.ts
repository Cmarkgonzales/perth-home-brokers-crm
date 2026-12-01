import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  agencyReceivedForDeal,
  buildDealFinancialSummary,
  invoiceBalance,
} from '@/domain/finance/finance-summary'
import type {
  AgencyInvoice,
  FinancialObligation,
  Payment,
  ThirdPartyInvoice,
} from '@/domain/finance/finance.types'

const WILLIAMS_DEAL = 'PHB-2026-00142'

describe('finance summary', () => {
  it('keeps package value separate from agency revenue on Williams deal', () => {
    const obligations: FinancialObligation[] = [
      {
        id: 'obl-agency-1',
        dealId: WILLIAMS_DEAL,
        description: 'Consultation and package management fee',
        amount: 18000,
        payeeKind: 'agency',
        payeeName: 'Perth Home Brokers',
      },
    ]
    const summary = buildDealFinancialSummary({
      dealId: WILLIAMS_DEAL,
      packageValue: 578200,
      obligations,
      invoices: [],
      payments: [],
      milestones: [],
      referenceDate: '2026-03-20',
    })
    assert.equal(summary.packageValue, 578200)
    assert.equal(summary.agencyRevenue, 18000)
    assert.notEqual(summary.packageValue, summary.agencyRevenue)
  })

  it('decreases invoice balance when customer partially pays agency', () => {
    const invoice: AgencyInvoice = {
      id: 'inv-1',
      dealId: WILLIAMS_DEAL,
      issuer: 'agency',
      status: 'issued',
      lineItems: [{ description: 'Service fee', quantity: 1, unitPriceExGst: 16363.64 }],
      totalIncGst: 18000,
      gstAmount: 1636.36,
      invoiceNumber: 'PHB-INV-0001',
    }
    const payments: Payment[] = [
      {
        id: 'pay-1',
        dealId: WILLIAMS_DEAL,
        invoiceId: 'inv-1',
        amount: 8000,
        payeeKind: 'agency',
        payeeName: 'Perth Home Brokers',
        payerName: 'Sarah Williams',
        paidAt: '2026-03-01',
        method: 'Bank transfer',
        verificationStatus: 'verified',
      },
    ]
  assert.equal(invoiceBalance(invoice, payments), 10000)
  })

  it('does not change agency received when customer pays builder', () => {
    const builderInvoice: ThirdPartyInvoice = {
      id: 'inv-bldr-1',
      dealId: WILLIAMS_DEAL,
      issuer: 'third-party',
      status: 'paid',
      externalIssuerName: 'Summit Homes',
      lineItems: [{ description: 'Builder deposit', quantity: 1, unitPriceExGst: 30000 }],
      totalIncGst: 30000,
      gstAmount: 0,
    }
    const payments: Payment[] = [
      {
        id: 'pay-bldr',
        dealId: WILLIAMS_DEAL,
        invoiceId: 'inv-bldr-1',
        amount: 30000,
        payeeKind: 'builder',
        payeeName: 'Summit Homes',
        payerName: 'Sarah Williams',
        paidAt: '2026-03-05',
        method: 'Direct to builder',
        verificationStatus: 'verified',
      },
    ]
    const before = agencyReceivedForDeal(WILLIAMS_DEAL, [])
    const after = agencyReceivedForDeal(WILLIAMS_DEAL, payments)
    assert.equal(before, 0)
    assert.equal(after, 0)
    assert.equal(invoiceBalance(builderInvoice, payments), 0)
  })
})