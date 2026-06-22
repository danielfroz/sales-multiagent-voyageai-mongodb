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
      fn: (prev: Opportunity, next: Partial<Opportunity>) => ({
        ...prev,
        ...next,
        updated: new Date(),
      }),
    },
    default: () => ({
      id: '',
      customer: { id: '', name: '', mobile: '' },
      operation: null,
      location: null,
      budget: null,
      status: 'qualifying' as const,
      created: new Date(),
      updated: new Date(),
    }),
  }),
})

export type GraphStateType = z.infer<typeof GraphState>
