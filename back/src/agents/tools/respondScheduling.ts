import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const RESPOND_SCHEDULING_TOOL_NAME = "respond_scheduling"

export const respondSchedulingSchema = z.object({
  message: z.string().describe("The conversational reply to show to the customer, in their language."),
  visit: z.object({
    confirmed: z.boolean().describe("Set to true only when a visit has been successfully booked OR the customer has confirmed they already visited the property."),
  }),
  resetToQualification: z.boolean().describe(
    "Set to true ONLY when the customer explicitly wants to change their qualification " +
    "(e.g. a different city/area, a different budget, switch buy<->rent, or pick a different property) " +
    "or start over. Picking a different visit time/date for the SAME property is NOT a reset. " +
    "When true, the conversation is handed back to the qualification stage; do not include a transition message."
  ),
})

export const respondScheduling = tool(
  // deno-lint-ignore require-await
  async (args) => JSON.stringify(args),
  {
    name: RESPOND_SCHEDULING_TOOL_NAME,
    description: "Deliver a conversational reply to the customer and report whether a property visit has been confirmed. Call this on every turn where you are not invoking a business tool.",
    schema: respondSchedulingSchema,
  }
)
