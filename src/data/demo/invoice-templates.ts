import type { InvoiceTemplate } from '@/domain/finance/invoice-template.types'

export const demoCatalogInvoiceTemplates: InvoiceTemplate[] = [
  {
    id: 'inv-tpl-consultation',
    name: 'Consultation & package management',
    origin: 'catalog',
    description:
      'Standard agency fee for consultation, package configuration, and broker coordination.',
    lineItems: [
      {
        description: 'Consultation and package management',
        quantity: 1,
        unitPriceExGst: 16363.64,
      },
    ],
    defaultDueDays: 14,
    paymentTermsNote: 'Due within 14 days of invoice date.',
  },
  {
    id: 'inv-tpl-coordination',
    name: 'Package coordination',
    origin: 'catalog',
    description: 'Coordination fee for land, builder, and client workflow.',
    lineItems: [
      {
        description: 'Package coordination',
        quantity: 1,
        unitPriceExGst: 13636.36,
      },
    ],
    defaultDueDays: 21,
    paymentTermsNote: 'Due within 21 days of invoice date.',
  },
  {
    id: 'inv-tpl-admin',
    name: 'Administration & document management',
    origin: 'catalog',
    description: 'Document preparation, approval tracking, and client updates.',
    lineItems: [
      {
        description: 'Administration and document management',
        quantity: 1,
        unitPriceExGst: 909.09,
      },
      {
        description: 'Approval workflow support',
        quantity: 1,
        unitPriceExGst: 454.55,
      },
    ],
    defaultDueDays: 7,
    paymentTermsNote: 'Due within 7 days of invoice date.',
  },
]

export function getCatalogInvoiceTemplateById (
  id: string
): InvoiceTemplate | undefined {
  return demoCatalogInvoiceTemplates.find((template) => template.id === id)
}