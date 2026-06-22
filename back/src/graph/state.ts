import { Opportunity } from "@/models/dtos/index.ts";
import { MessagesZodState } from "@langchain/langgraph";
import { withLangGraph } from "@langchain/langgraph/zod";
import { z } from "zod";

export type Stage = "qualifying" | "scheduling" | "completed"

export const GraphState = z.object({
  messages: MessagesZodState.shape.messages,

  stage: z.custom<Stage>().default("qualifying"),

  opportunity: withLangGraph(z.custom<Opportunity>(), {
    reducer: {
      // Return type annotated as Opportunity so the channel's value type matches
      // the schema (Date|string) instead of being narrowed to Date by `new Date()`.
      fn: (prev: Opportunity, next: Partial<Opportunity>): Opportunity => ({
        ...prev,
        ...next,
        updated: new Date(),
      }),
    },
    default: (): Opportunity => ({
      id: '',
      customer: { id: '', name: '', mobile: '' },
      status: 'qualifying',
      created: new Date(),
      updated: new Date(),
    }),
  }),
})

export type GraphStateType = z.infer<typeof GraphState>
