import { Visit } from "@/models/dtos/index.ts";

export interface VisitRepo {
  get(args: VisitRepo.Get): Promise<Visit | undefined>
  list(args: VisitRepo.List): Promise<Visit[]>
  save(args: VisitRepo.Save): Promise<void>
}

export namespace VisitRepo {
  export interface Get {
    id: string
  }

  export interface List {
    propertyId?: string
    customerId?: string
  }

  export interface Save {
    visit: Visit
  }
}
