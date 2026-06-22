import { Opportunity } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Query, QueryHandler, QueryResult, Route } from "@danielfroz/sloth";

interface ListQuery extends Query {}
interface ListQueryResult extends QueryResult {
  opportunities?: Opportunity[]
}

@Route('/opportunity/list')
export class ListHandler implements QueryHandler<ListQuery, ListQueryResult> {
  constructor(
    private readonly ropp = DI.inject(Types.Repos.Opportunity),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(query: ListQuery): Promise<ListQueryResult> {
    if(!query)
      throw new Errors.ArgumentError('query')

    const { id, sid } = query
    const log = this.log.child({ mod: 'opportunity.list', sid })

    const opportunities = await this.ropp.list()

    log.info({ msg: 'opportunities returned', count: opportunities?.length ?? 0 })

    return {
      id,
      sid,
      opportunities,
    }
  }
}
