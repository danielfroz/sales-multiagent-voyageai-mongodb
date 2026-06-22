import { Message } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Query, QueryHandler, QueryResult, Route } from "@danielfroz/sloth";

interface ListQuery extends Query {
  customer: string
  opportunity: string
}

interface ListQueryResult extends QueryResult {
  messages?: Message[]
}

@Route('/chat/message/list')
export class ListHandler implements QueryHandler<ListQuery, ListQueryResult> {
  constructor(
    private readonly rmsg = DI.inject(Types.Repos.Message),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(query: ListQuery): Promise<ListQueryResult> {
    if(!query)
      throw new Errors.ArgumentError('query')
    if(!query.customer)
      throw new Errors.ArgumentError('query.customer')
    if(!query.opportunity)
      throw new Errors.ArgumentError('query.opportunity')

    const { id, sid, customer, opportunity } = query
    const log = this.log.child({ mod: 'chat.message.list', sid })

    const messages = await this.rmsg.list({ customer, opportunity })

    log.info({ msg: 'messages returned', customer, opportunity, count: messages?.length ?? 0 })

    return {
      id,
      sid,
      messages,
    }
  }
}
