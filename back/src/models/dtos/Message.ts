export interface Message {
  id: string
  opportunity: string
  customer: {
    id: string
    name: string
    mobile: string
  }
  role: 'human' | 'ai'
  content: string
  stage?: string
  created: Date
}
