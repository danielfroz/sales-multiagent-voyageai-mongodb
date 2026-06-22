import { Property } from "@/models/dtos/index.ts";
import { PropertyRepo } from "@/repos/PropertyRepo.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Repository } from "@danielfroz/sloth";
import { Collection } from "mongodb";

const COLLECTION = 'property'

@Repository(Types.Repos.Property)
export class PropertyMongo implements PropertyRepo {
  private coll: Collection<Property>

  constructor(
    readonly db = DI.inject(Types.Mongo.Db)
  ) {
    this.coll = db.collection<Property>(COLLECTION)
  }

  async delete(args: PropertyRepo.Delete): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.id)
      throw new Errors.ArgumentError('args.id')
    await this.coll.deleteOne({ id: args.id })
  }

  async get(args: PropertyRepo.Get): Promise<Property | undefined> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.id)
      throw new Errors.ArgumentError('args.id')
    const { id } = args
    return await this.coll.findOne({ id }) || undefined
  }

  async list(): Promise<Property[]> {
    const cur = this.coll.find({}, { projection: { _id: 0, embeddings: 0 } }).sort({ name: 1 })
    try {
      return await cur.toArray()
    }
    finally {
      await cur.close()
    }
  }

  async save(args: PropertyRepo.Save): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.property)
      throw new Errors.ArgumentError('args.property')

    const dao = args.property

    await this.coll.replaceOne({ id: dao.id }, dao, { upsert: true })
  }

  async search(args: PropertyRepo.Search): Promise<Property[]> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.embeddings)
      throw new Errors.ArgumentError('args.embeddings')

    const { embeddings, type, budget, limit = 5 } = args

    const filter: Record<string, unknown> = {}
    if(type) filter.type = type
    if(budget) filter.price = { $lte: budget }

    const pipeline = [
      {
        $vectorSearch: {
          index: "property_vector_index",
          path: "embeddings",
          queryVector: embeddings,
          numCandidates: 100,
          limit,
          filter: Object.keys(filter).length > 0 ? filter : undefined,
        },
      },
      {
        $project: {
          _id: 0,
          embeddings: 0,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]

    const cur = this.coll.aggregate<Property>(pipeline)
    try {
      return await cur.toArray()
    }
    finally {
      await cur.close()
    }
  }
}
