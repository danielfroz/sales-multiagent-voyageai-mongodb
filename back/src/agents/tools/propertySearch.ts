import { Types } from "@/types.ts";
import { container } from "@danielfroz/sloth";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const propertySearch = tool(
  async ({ query, type, maxBudget, city }) => {
    const log = container.resolve(Types.Log)
    const embeddings = container.resolve(Types.Embeddings)
    const propertyRepo = container.resolve(Types.Repos.Property)

    log.info({ msg: 'searching properties', query, type, maxBudget, city })

    // City is folded into the semantic query (no longer a structured filter).
    const semanticQuery = city ? `${query} in ${city}` : query
    const queryVector = await embeddings.embedQuery(semanticQuery)

    const results = await propertyRepo.search({
      embeddings: queryVector,
      type,
      budget: maxBudget,
    })

    if (results.length === 0) {
      return "No properties found matching your criteria. Try broadening your search."
    }

    return JSON.stringify(results, null, 2)
  },
  {
    name: "property_search",
    description: "Search RS Inc property listings by natural language description. Use this to find properties matching customer preferences.",
    schema: z.object({
      query: z.string().describe("Natural language description of desired property"),
      type: z.enum(["renting", "selling"]).optional().describe("Whether the property is for renting or selling"),
      maxBudget: z.number().optional().describe("Maximum budget in local currency"),
      city: z.string().optional().describe("City to search within"),
    }),
  }
)
