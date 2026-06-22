import { Types } from "@/types.ts";
import { container, Initializer } from "@danielfroz/sloth";
import { MongoClient } from "mongodb";

export class MongoInit implements Initializer {
  async init() {
    const log = container.resolve(Types.Log)
    const uri = container.resolve(Types.Apikeys.MongoUri)
    const dbName = Deno.env.get('MONGODB_DATABASE') || 'realstate'

    const client = new MongoClient(uri)
    await client.connect()

    const db = client.db(dbName)
    container.register(Types.Mongo.Db, { useValue: db })

    log.info({ msg: 'MongoDB initialized', database: dbName })
  }
}
