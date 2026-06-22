import { Message } from "@/models/dtos/index.ts";
import { MessageRepo } from "@/repos/MessageRepo.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Repository } from "@danielfroz/sloth";
import { Collection } from "mongodb";

const COLLECTION = 'message'

@Repository(Types.Repos.Message)
export class MessageMongo implements MessageRepo {
  private coll: Collection<Message>

  constructor(
    readonly db = DI.inject(Types.Mongo.Db),
  ) {
    this.coll = db.collection<Message>(COLLECTION)
  }

  async list(args: MessageRepo.List): Promise<Message[]> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.customer)
      throw new Errors.ArgumentError('args.customer')

    const { customer, opportunity, since } = args

    // deno-lint-ignore no-explicit-any
    const filter: any = { 'customer.id': customer }
    if(opportunity) filter.opportunity = opportunity
    if(since) filter.created = { $gt: since }
    const cur = this.coll.find(filter).sort({ created: 1 })
    try {
      return await cur.toArray()
    }
    finally {
      await cur.close()
    }
  }

  async save(args: MessageRepo.Save): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.message)
      throw new Errors.ArgumentError('args.message')
    await this.coll.insertOne(args.message)
  }
}
