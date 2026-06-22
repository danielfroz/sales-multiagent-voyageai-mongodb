export interface Message {
  id: string
  opportunity: string
  customer: {
    id: string
    name: string
    mobile: string
  }
  role: Message.Role
  content: string
  stage?: string
  created: Date|string
}

export namespace Message {
  export const Roles = [ 'human', 'ai' ] as const
  export type Role = typeof Roles[number]
}
