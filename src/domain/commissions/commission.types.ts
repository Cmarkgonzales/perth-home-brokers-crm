export type CommissionStatus = 'pipeline' | 'expected' | 'paid'

export interface CommissionSplit {
  party: string
  percentage: number
  amount: number
}

export interface Commission {
  id: string
  dealId: string
  dealName: string
  consultant: string
  dealValue: number
  commissionRate: number
  grossCommission: number
  consultantAmount: number
  officeAmount: number
  status: CommissionStatus
  period: string
  /** Lifecycle amounts; finance store is source of truth when present */
  earnedAmount?: number
  receivedAmount?: number
  payableAmount?: number
  paidToBrokerAmount?: number
}

export interface CommissionSummary {
  period: string
  pipeline: number
  expected: number
  paid: number
}
