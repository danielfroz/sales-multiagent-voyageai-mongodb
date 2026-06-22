import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const RESPOND_QUALIFYING_TOOL_NAME = "respond_qualifying"

export const respondQualifyingSchema = z.object({
  message: z.string().describe("The conversational reply to show to the customer, in their language."),
  qualification: z.object({
    intent: z.enum(["buy", "rent", "unknown"]).describe("Whether the customer wants to buy or rent. Use 'unknown' if not yet provided."),
    location: z.string().describe("The city or area name as stated by the customer (e.g. 'Santiago'). Use 'unknown' if not yet provided."),
    budget: z.number().describe("Numeric budget value (e.g. 500000). Use 0 if not yet provided."),
  }),
  selectedProperty: z.object({
    id: z.string().describe("Property id as returned by property_search."),
    name: z.string().describe("Property name as returned by property_search."),
    city: z.string().describe("Property city as returned by property_search."),
    price: z.number().describe("Property price as returned by property_search."),
    size: z.number().describe("Property size as returned by property_search."),
  }).nullable().describe("The property the customer is currently leaning toward. Set whenever the customer expresses a preference for a specific listing returned by property_search. Set to null until then, or if the customer changes their mind."),
  readyToVisit: z.boolean().describe("Set to true ONLY after the customer has explicitly confirmed they want to schedule a visit for the selectedProperty (e.g. 'yes, let's book it', 'I want to see it'). Mere interest or asking questions about a property is NOT enough."),
})

export const respondQualifying = tool(
  // deno-lint-ignore require-await
  async (args) => JSON.stringify(args),
  {
    name: RESPOND_QUALIFYING_TOOL_NAME,
    description: "Deliver a conversational reply to the customer and report the latest known qualification state (intent, location, budget), the property they are currently considering, and whether they have confirmed they are ready to schedule a visit. Call this on every turn where you are not invoking a business tool.",
    schema: respondQualifyingSchema,
  }
)
