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

  /**
   * Unfortunately typescript has no strong typing so this help us to keep
   * it consistent with the DTO definition. Also derives the time series
   * metaField (`meta`) which is not part of the DTO.
   *
   * @returns Message Doc (StoredMessage)
   */
  private _doc(dao: Message): any {
    if(!dao)
      throw new Errors.ArgumentError('dao')
    if(!dao.id)
      throw new Errors.ArgumentError('dao.id')
    if(!dao.opportunity)
      throw new Errors.ArgumentError('dao.opportunity')
    if(!dao.customer)
      throw new Errors.ArgumentError('dao.customer')
    if(!dao.customer.id)
      throw new Errors.ArgumentError('dao.customer.id')
    if(!dao.customer.name)
      throw new Errors.ArgumentError('dao.customer.name')
    if(!dao.customer.mobile)
      throw new Errors.ArgumentError('dao.customer.mobile')
    if(!dao.role)
      throw new Errors.ArgumentError('dao.role')
    if(!Message.Roles.includes(dao.role))
      throw new Errors.ArgumentError('dao.role.invalid')
    if(!dao.content)
      throw new Errors.ArgumentError('dao.content')
    if(!dao.created)
      throw new Errors.ArgumentError('dao.created')

    return {
      id: dao.id,
      opportunity: dao.opportunity,
      customer: {
        id: dao.customer.id,
        name: dao.customer.name,
        mobile: dao.customer.mobile,
      },
      role: dao.role,
      content: dao.content,
      stage: dao.stage,
      created: new Date(dao.created),
      // time series metaField — derived here, not part of the DTO.
      meta: {
        customer: dao.customer.id,
        opportunity: dao.opportunity,
      },
    }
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
    const doc = this._doc(args.message)
    await this.coll.insertOne(doc)
  }
}
