export interface Opportunity {
  id: string
  customer: {
    id: string
    name: string
    mobile: string
  }
  created: Date
  updated: Date
  operation: 'buy' | 'rent' | null
  location: string | null
  budget: number | null
  property?: {
    id: string
    name: string
    city: string
    price: number
    size: number
  }
  status: 'qualifying' | 'scheduling' | 'completed'
  summary?: string
  summaryUntilCreated?: Date
}