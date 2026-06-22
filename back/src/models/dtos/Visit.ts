export interface Visit {
  id: string
  date: string
  time: string
  customer: {
    id: string
    name: string
    mobile?: string
  }
  rsagent: {
    id: string
    name: string
  }
  property: {
    id: string
    name: string
    address: string
  }
  confirmed?: Date | string
  created: Date | string
  updated: Date | string
}