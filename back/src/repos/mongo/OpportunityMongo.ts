import { Opportunity } from "@/models/dtos/index.ts";
import { OpportunityRepo } from "@/repos/OpportunityRepo.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Repository } from "@danielfroz/sloth";
import { Collection } from "mongodb";

const COLLECTION = 'opportunity'

@Repository(Types.Repos.Opportunity)
export class OpportunityMongo implements OpportunityRepo {
  private coll: Collection<Opportunity>

  constructor(
    readonly db = DI.inject(Types.Mongo.Db)
  ) {
    this.coll = db.collection<Opportunity>(COLLECTION)
  }

  /**
   * Unfortunately typescript has no strong typing so this help us to keep 
   * it consistent with the DTO definition
   * 
   * @returns Opportunity Doc
   */
  private _doc(dao: Opportunity): any {
    if(!dao)
      throw new Errors.ArgumentError('dao')
    if(!dao.id)
      throw new Errors.ArgumentError('dao.id')
    if(!dao.created)
      throw new Errors.ArgumentError('dao.created')
    if(!dao.updated)
      throw new Errors.ArgumentError('dao.updated')
    if(!dao.customer)
      throw new Errors.ArgumentError('dao.customer')
    if(!dao.customer.id)
      throw new Errors.ArgumentError('dao.customer.id')
    if(!dao.customer.name)
      throw new Errors.ArgumentError('dao.customer.name')
    if(dao.operation) {
      if(!Opportunity.Operations.includes(dao.operation))
        throw new Errors.ArgumentError('dao.operation.invalid')
    }
    if(dao.status) {
      if(!Opportunity.Statuses.includes(dao.status))
        throw new Errors.ArgumentError('dao.status.invalid')
    }
    if(dao.budget) {
      if(typeof(dao.budget) !== 'number')
        throw new Errors.ArgumentError('dao.budget.number')
    }
    if(dao.property) {
      if(!dao.property.id)
        throw new Errors.ArgumentError('dao.property.id')
      if(!dao.property.name)
        throw new Errors.ArgumentError('dao.property.name')
      if(!dao.property.city)
        throw new Errors.ArgumentError('dao.property.city')
      if(dao.property.price == null)
        throw new Errors.ArgumentError('dao.property.price')
      if(typeof(dao.property.price) !== 'number')
        throw new Errors.ArgumentError('dao.property.price.number')
      if(dao.property.size == null)
        throw new Errors.ArgumentError('dao.property.size')
      if(typeof(dao.property.size) !== 'number')
        throw new Errors.ArgumentError('dao.property.size.number')
    }
    return {
      id: dao.id,
      created: new Date(dao.created),
      updated: new Date(dao.updated),
      customer: dao.customer ? {
        id: dao.customer.id,
        name: dao.customer.name,
        mobile: dao.customer.mobile
      }: undefined,
      property: dao.property ? {
        id: dao.property.id,
        name: dao.property.name,
        city: dao.property.city,
        price: dao.property.price,
        size: dao.property.size,
      }: undefined,
      operation: dao.operation,
      status: dao.status,
      location: dao.location,
      budget: dao.budget,
      summary: dao.summary,
      summaryUntilCreated: dao.summaryUntilCreated ? new Date(dao.summaryUntilCreated): null,
    }
  }

  async get(args: OpportunityRepo.Get): Promise<Opportunity | undefined> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.id)
      throw new Errors.ArgumentError('args.id')
    const { id } = args
    return await this.coll.findOne({ id }) || undefined
  }

  async getActiveByCustomer(args: OpportunityRepo.GetActiveByCustomer): Promise<Opportunity | undefined> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.customer)
      throw new Errors.ArgumentError('args.customer')
    const { customer } = args
    return await this.coll.findOne(
      { 'customer.id': customer, status: { $in: ['qualifying', 'scheduling'] } },
      { sort: { updated: -1 } },
    ) || undefined
  }

  async list(): Promise<Opportunity[]> {
    const cur = this.coll.find({}, { projection: { _id: 0 } }).sort({ updated: -1 })
    try {
      return await cur.toArray()
    }
    finally {
      await cur.close()
    }
  }

  async save(args: OpportunityRepo.Save): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.opportunity)
      throw new Errors.ArgumentError('args.opportunity')
    const doc = this._doc(args.opportunity)
    await this.coll.replaceOne({ id: doc.id }, doc, { upsert: true })
  }
}
