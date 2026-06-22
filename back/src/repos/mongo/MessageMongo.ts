import { Message } from "@/models/dtos/index.ts";
import { MessageRepo } from "@/repos/MessageRepo.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Repository } from "@danielfroz/sloth";
import { Collection } from "mongodb";

const COLLECTION = 'message'

// Stored shape: the Message DTO plus the time series metaField. `meta` is derived
// on write and projected out on read, so it never leaks into the domain DTO.
type StoredMessage = Message & {
  meta: { customer: string; opportunity: string }
}

@Repository(Types.Repos.Message)
export class MessageMongo implements MessageRepo {
  private coll: Collection<StoredMessage>

  constructor(
    readonly db = DI.inject(Types.Mongo.Db),
  ) {
    this.coll = db.collection<StoredMessage>(COLLECTION)
  }

  async list(args: MessageRepo.List): Promise<Message[]> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.customer)
      throw new Errors.ArgumentError('args.customer')

    const { customer, opportunity, since } = args

    // Query the time series metaField for index efficiency. `customer` arg is the id.
    // deno-lint-ignore no-explicit-any
    const filter: any = { 'meta.customer': customer }
    if(opportunity) filter['meta.opportunity'] = opportunity
    if(since) filter.created = { $gt: since }
    const cur = this.coll.find(filter, { projection: { _id: 0, meta: 0 } }).sort({ created: 1 })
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
    const msg = args.message
    // `meta` is the time series metaField — derived here, not part of the DTO.
    await this.coll.insertOne({
      ...msg,
      meta: { customer: msg.customer.id, opportunity: msg.opportunity },
    })
  }
}
