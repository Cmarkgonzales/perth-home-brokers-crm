import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { calculateInvoiceAmounts } from '@/domain/finance/invoice-template-utils'

describe('calculateInvoiceAmounts', () => {
  it('sums line items and applies GST', () => {
    const amounts = calculateInvoiceAmounts(
      [
        { description: 'Fee', quantity: 1, unitPriceExGst: 100 },
        { description: 'Extra', quantity: 2, unitPriceExGst: 50 },
      ],
      0.1
    )
    assert.equal(amounts.subtotalExGst, 200)
    assert.equal(amounts.gstAmount, 20)
    assert.equal(amounts.totalIncGst, 220)
  })
})