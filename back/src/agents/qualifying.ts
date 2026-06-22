import { QUALIFYING_SYSTEM_PROMPT } from "@/agents/prompts/qualifying.ts";
import { propertySearch, RESPOND_QUALIFYING_TOOL_NAME, respondQualifying } from "@/agents/tools/index.ts";
import { type GraphStateType } from "@/graph/state.ts";
import { Types } from "@/types.ts";
import { container, Errors } from "@danielfroz/sloth";
import { AIMessage, SystemMessage } from "@langchain/core/messages";

const businessTools = [propertySearch]
const tools = [...businessTools, respondQualifying]

interface QualifyingResponseArgs {
  message: string
  qualification: {
    intent: 'buy' | 'rent' | 'unknown'
    location: string
    budget: number
  }
  selectedProperty: {
    id: string
    name: string
    city: string
    price: number
    size: number
  } | null
  readyToVisit: boolean
}

export async function qualifyingAgent(state: GraphStateType) {
  const log = container.resolve(Types.Log)
  const llm = container.resolve(Types.Llm)

  log.info({ msg: 'qualifying agent invoked', stage: state.stage })

  const opp = state.opportunity
  const stateJson: Record<string, unknown> = {
    qualification: {
      intent: opp.operation ?? 'unknown',
      location: opp.location ?? 'unknown',
      budget: opp.budget ?? 0,
    },
    selectedProperty: opp.property ?? null,
  }
  if(opp.summary) stateJson.priorConversationSummary = opp.summary
  const context = `Current state:\n${JSON.stringify(stateJson)}`

  const llmWithTools = llm.bindTools(tools, { tool_choice: 'any' })

  const response = await llmWithTools.invoke([
    new SystemMessage({
      content: [
        // deno-lint-ignore no-explicit-any
        { type: "text", text: QUALIFYING_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } } as any,
        // deno-lint-ignore no-explicit-any
        { type: "text", text: context, cache_control: { type: "ephemeral" } } as any,
      ],
    }),
    ...state.messages,
  ])

  // deno-lint-ignore no-explicit-any
  const toolCalls: any[] = (response as any).tool_calls ?? []
  if(toolCalls.length === 0) {
    throw new Errors.CodeError('agent.qualifying.tools', 'qualifying agent did not call any tool')
  }

  const respondCall = toolCalls.find(c => c.name === RESPOND_QUALIFYING_TOOL_NAME)
  if(!respondCall) {
    // Business tool call(s) — pass through to ToolNode
    return {
      messages: [response],
      opportunity: { ...state.opportunity },
    }
  }

  const args = respondCall.args as QualifyingResponseArgs
  const opportunity = { ...state.opportunity }
  const q = args.qualification
  if(q.intent === 'buy' || q.intent === 'rent') opportunity.operation = q.intent
  if(q.location && q.location !== 'unknown') opportunity.location = q.location
  if(q.budget && q.budget > 0) opportunity.budget = q.budget

  if(args.selectedProperty) {
    opportunity.property = args.selectedProperty
  }

  const qualified = !!(opportunity.operation && opportunity.location && opportunity.budget)
  if(qualified && opportunity.property && args.readyToVisit) {
    opportunity.status = 'scheduling'
    log.info({ msg: 'qualifying confirmed visit intent, advancing to scheduling', opportunity })
    // Suppress the qualifying agent's transition reply — the scheduling agent
    // will produce the user-facing message in the same turn via the handoff edge.
    return { opportunity }
  }

  return {
    messages: [new AIMessage(args.message)],
    opportunity,
  }
}

export const qualifyingTools = businessTools
