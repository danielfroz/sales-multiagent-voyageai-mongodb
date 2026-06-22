import { Property } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Query, QueryHandler, QueryResult, Route } from "@danielfroz/sloth";

interface ListQuery extends Query {}
interface ListQueryResult extends QueryResult {
  properties?: Property[]
}

@Route('/property/list')
export class ListHandler implements QueryHandler<ListQuery, ListQueryResult> {
  constructor(
    private readonly rprop = DI.inject(Types.Repos.Property),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(query: ListQuery): Promise<ListQueryResult> {
    if(!query)
      throw new Errors.ArgumentError('query')

    const { id, sid } = query
    const log = this.log.child({ mod: 'property.list', sid })

    const properties = await this.rprop.list()

    log.info({ msg: 'properties returned', count: properties?.length ?? 0 })

    return {
      id,
      sid,
      properties,
    }
  }
}
