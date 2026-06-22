import { Property } from "@/models/dtos/index.ts";

export interface PropertyRepo {
  delete(args: PropertyRepo.Delete): Promise<void>
  get(args: PropertyRepo.Get): Promise<Property|undefined>
  list(): Promise<Property[]>
  save(args: PropertyRepo.Save): Promise<void>
  search(args: PropertyRepo.Search): Promise<Property[]>
}

export namespace PropertyRepo {
  export interface Delete {
    id: string
  }

  export interface Get {
    id: string
  }

  export interface Save {
    property: Property
  }

  export interface Search {
    embeddings: number[]
    type?: 'renting' | 'selling'
    budget?: number
    limit?: number
  }
}
