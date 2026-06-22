import { SCHEDULING_SYSTEM_PROMPT } from "@/agents/prompts/scheduling.ts";
import { RESPOND_SCHEDULING_TOOL_NAME, respondScheduling, visitBook, visitCheckAvailability } from "@/agents/tools/index.ts";
import { type GraphStateType } from "@/graph/state.ts";
import { Types } from "@/types.ts";
import { container } from "@danielfroz/sloth";
import { AIMessage, SystemMessage } from "@langchain/core/messages";

const businessTools = [visitCheckAvailability, visitBook]
const tools = [...businessTools, respondScheduling]

interface SchedulingResponseArgs {
  message: string
  visit: {
    confirmed: boolean
  }
  resetToQualification: boolean
}

export async function schedulingAgent(state: GraphStateType) {
  const log = container.resolve(Types.Log)
  const llm = container.resolve(Types.Llm)

  log.info({ msg: 'scheduling agent invoked', stage: state.stage })

  const today = new Date().toISOString()

  const opp = state.opportunity
  const stateJson: Record<string, unknown> = {
    customer: opp.customer,
    opportunity: {
      operation: opp.operation,
      location: opp.location,
      budget: opp.budget,
      property: opp.property ?? null,
    },
    today,
  }
  if(opp.summary) stateJson.priorConversationSummary = opp.summary
  const context = `Current state:\n${JSON.stringify(stateJson)}`

  const llmWithTools = llm.bindTools(tools, { tool_choice: 'any' })

  const response = await llmWithTools.invoke([
    new SystemMessage({
      content: [
        // deno-lint-ignore no-explicit-any
        { type: "text", text: SCHEDULING_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } } as any,
        // deno-lint-ignore no-explicit-any
        { type: "text", text: context, cache_control: { type: "ephemeral" } } as any,
      ],
    }),
    ...state.messages,
  ])

  // deno-lint-ignore no-explicit-any
  const toolCalls: any[] = (response as any).tool_calls ?? []

  if(toolCalls.length === 0) {
    throw new Error('scheduling agent did not call any tool')
  }

  const respondCall = toolCalls.find(c => c.name === RESPOND_SCHEDULING_TOOL_NAME)
  if(!respondCall) {
    return {
      messages: [response],
      opportunity: { ...state.opportunity },
    }
  }

  const args = respondCall.args as SchedulingResponseArgs
  const opportunity = { ...state.opportunity }

  if(args.resetToQualification) {
    opportunity.status = 'qualifying'
    opportunity.property = undefined
    log.info({ msg: 'scheduling reset requested, returning to qualification', opportunity })
    // Suppress the reply — the qualifying agent will respond via the handoff edge.
    return { opportunity }
  }

  if(args.visit?.confirmed) {
    opportunity.status = 'completed'
    log.info({ msg: 'visit confirmed, pipeline completed', opportunity })
  }

  return {
    messages: [new AIMessage(args.message)],
    opportunity,
  }
}

export const schedulingTools = businessTools
