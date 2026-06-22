import { Customer } from "@/models/dtos/Customer.ts";
import { CustomerRepo } from "@/repos/CustomerRepo.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Repository } from "@danielfroz/sloth";
import { Collection } from "mongodb";

const COLLECTION = 'customer'

@Repository(Types.Repos.Customer)
export class CustomerMongo implements CustomerRepo {
  private coll: Collection<Customer>

  constructor(
    readonly db = DI.inject(Types.Mongo.Db),
  ) {
    this.coll = db.collection<Customer>(COLLECTION)
  }

  private _doc(dao: Customer): any {
    if(!dao)
      throw new Errors.ArgumentError('dao')
    if(!dao.id)
      throw new Errors.ArgumentError('dao.id')
    if(!dao.mobile)
      throw new Errors.ArgumentError('dao.mobile')
    return {
      id: dao.id,
      name: dao.name,
      mobile: dao.mobile,
    }
  }

  async delete(args: CustomerRepo.Delete): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.id)
      throw new Errors.ArgumentError('args.id')
    await this.coll.deleteOne({ id: args.id })
  }

  async list(): Promise<Customer[]> {
    const cur = this.coll.find({}).sort({ name: 1 })
    try {
      return await cur.toArray()
    }
    finally {
      await cur.close()
    }
  }

  async save(args: CustomerRepo.Save): Promise<void> {
    if(!args)
      throw new Errors.ArgumentError('args')
    if(!args.customer)
      throw new Errors.ArgumentError('args.customer')
    const doc = this._doc(args.customer)
    await this.coll.replaceOne({ id: doc.id }, doc, { upsert: true })
  }
}