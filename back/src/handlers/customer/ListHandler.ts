import { Customer } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Query, QueryHandler, QueryResult, Route } from "@danielfroz/sloth";

interface ListQuery extends Query {}
interface ListQueryResult extends QueryResult {
  customers?: Customer[]
}

@Route('/customer/list')
export class ListHandler implements QueryHandler<ListQuery, ListQueryResult> {
  constructor(
    private readonly rcus = DI.inject(Types.Repos.Customer),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(query: ListQuery): Promise<ListQueryResult> {
    if(!query)
      throw new Errors.ArgumentError('query')

    const { id, sid } = query
    const log = this.log.child({ mod: 'customer.list', sid })

    const customers = await this.rcus.list()

    log.info({ msg: 'customers returned', customers: customers?.length ?? 0 })

    return {
      id,
      sid,
      customers
    }
  }
}