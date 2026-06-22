import { Opportunity } from "@/models/dtos/index.ts";

export interface OpportunityRepo {
  get(args: OpportunityRepo.Get): Promise<Opportunity | undefined>
  getActiveByCustomer(args: OpportunityRepo.GetActiveByCustomer): Promise<Opportunity | undefined>
  list(): Promise<Opportunity[]>
  save(args: OpportunityRepo.Save): Promise<void>
}

export namespace OpportunityRepo {
  export interface Get {
    id: string
  }

  export interface GetActiveByCustomer {
    customer: string
  }

  export interface Save {
    opportunity: Opportunity
  }
}
