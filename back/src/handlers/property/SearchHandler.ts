import { Property } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { DI, Errors, Query, QueryHandler, QueryResult, Route } from "@danielfroz/sloth";

interface SearchQuery extends Query {
  query: string
  type?: 'renting' | 'selling'
  city?: string
  maxBudget?: number
  limit?: number
}

interface SearchQueryResult extends QueryResult {
  properties?: Property[]
}

@Route('/property/search')
export class SearchHandler implements QueryHandler<SearchQuery, SearchQueryResult> {
  constructor(
    private readonly rprop = DI.inject(Types.Repos.Property),
    private readonly emb = DI.inject(Types.Embeddings),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(q: SearchQuery): Promise<SearchQueryResult> {
    if(!q)
      throw new Errors.ArgumentError('query')
    if(!q.query)
      throw new Errors.ArgumentError('query.query')

    const { id, sid, query, type, city, maxBudget, limit } = q
    const log = this.log.child({ mod: 'property.search', sid })

    // City is folded into the semantic query (no longer a structured filter).
    const semanticQuery = city ? `${query} in ${city}` : query
    const queryVector = await this.emb.embedQuery(semanticQuery)

    const properties = await this.rprop.search({
      embeddings: queryVector,
      type,
      budget: maxBudget,
      limit,
    })

    log.info({ msg: 'properties found', count: properties.length })

    return {
      id,
      sid,
      properties,
    }
  }
}
