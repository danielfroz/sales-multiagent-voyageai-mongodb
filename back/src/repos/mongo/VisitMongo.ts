import { Visit } from "@/models/dtos/index.ts";
import { VisitRepo } from "@/repos/VisitRepo.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Repository } from "@danielfroz/sloth";
import { Collection } from "mongodb";

const COLLECTION = 'visit'

@Repository(Types.Repos.Visit)
export class VisitMongo implements VisitRepo {
  private coll: Collection<Visit>

  constructor(
    readonly db = DI.inject(Types.Mongo.Db)
  ) {
    this.coll = db.collection<Visit>(COLLECTION)
  }

  async get(args: VisitRepo.Get): Promise<Visit | undefined> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.id)
      throw new Errors.ArgumentError('args.id')
    const { id } = args
    return await this.coll.findOne({ id }) || undefined
  }

  async list(args: VisitRepo.List): Promise<Visit[]> {
    if(!args)
      throw new Errors.ArgumentError('args')

    const filter: Record<string, unknown> = {}
    if(args.propertyId) filter['property.id'] = args.propertyId
    if(args.customerId) filter['customer.id'] = args.customerId

    const cur = this.coll.find(filter, { projection: { _id: 0 } }).sort({ date: 1, time: 1 })
    try {
      return await cur.toArray()
    }
    finally {
      await cur.close()
    }
  }

  async save(args: VisitRepo.Save): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.visit)
      throw new Errors.ArgumentError('args.visit')
    const dao = args.visit
    await this.coll.replaceOne({ id: dao.id }, dao, { upsert: true })
  }
}
