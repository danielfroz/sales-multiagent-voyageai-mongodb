import { END } from "@langchain/langgraph";
import { type GraphStateType, type Stage } from "./state.ts";

export function routerNode(state: GraphStateType): { stage: Stage } {
  switch(state.opportunity.status) {
    case 'qualifying':
      return { stage: "qualifying" }
    case 'scheduling':
      return { stage: "scheduling" }
    case 'completed':
      return { stage: "completed" }
    default:
      return { stage: "qualifying" }
  }
}

export function routeByStage(state: GraphStateType): string {
  switch(state.stage) {
    case "qualifying": return "qualifying_agent"
    case "scheduling": return "scheduling_agent"
    case "completed": return END
    default: return "qualifying_agent"
  }
}

type AgentStatus = 'qualifying' | 'scheduling'

const ROUTABLE: ReadonlySet<string> = new Set<AgentStatus>([
  'qualifying', 'scheduling',
])

export function makeAfterAgent(expectedStatus: AgentStatus) {
  return function (state: GraphStateType): string {
    const lastMessage = state.messages[state.messages.length - 1]
    // deno-lint-ignore no-explicit-any
    if((lastMessage as any)?.tool_calls?.length > 0) {
      return "tools"
    }
    const status = state.opportunity.status
    if(status === expectedStatus) return "end"
    // Stage transition to another active stage: re-route through router so the
    // next-stage agent produces the user-facing reply in the same turn.
    if(ROUTABLE.has(status)) return "handoff"
    // Terminal status (completed, abandoned): end the turn.
    return "end"
  }
}
