import { Customer } from '@/models/dtos/index.ts'

export interface CustomerRepo {
  delete(args: CustomerRepo.Delete): Promise<void>
  list(): Promise<Customer[]>
  save(args: CustomerRepo.Save): Promise<void>
}

export namespace CustomerRepo {
  export interface Delete {
    id: string
  }

  export interface Save {
    customer: Customer
  }
}