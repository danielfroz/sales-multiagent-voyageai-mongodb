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
    const dao = args.opportunity
    await this.coll.replaceOne({ id: dao.id }, dao, { upsert: true })
  }
}
