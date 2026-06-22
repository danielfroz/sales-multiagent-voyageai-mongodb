export interface Opportunity {
  id: string
  customer: {
    id: string
    name: string
    mobile: string
  }
  created: Date|string
  updated: Date|string
  operation?: Opportunity.Operation
  location?: string 
  budget?: number
  property?: {
    id: string
    name: string
    city: string
    price: number
    size: number
  }
  status: Opportunity.Status
  summary?: string
  summaryUntilCreated?: Date|string
  /** Optimistic-concurrency version. Incremented on each persisted save. */
  version?: number
}

export namespace Opportunity {
  export const Operations = [ 'buy', 'rent' ] as const
  export type Operation = typeof Operations[number]

  export const Statuses = [ 'qualifying', 'scheduling', 'completed' ] as const
  export type Status = typeof Statuses[number]
}