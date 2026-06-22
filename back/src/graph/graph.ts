import { END, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { GraphState } from "./state.ts";
import { routerNode, routeByStage, makeAfterAgent } from "./router.ts";
import { qualifyingAgent, qualifyingTools } from "@/agents/qualifying.ts";
import { schedulingAgent, schedulingTools } from "@/agents/scheduling.ts";

export function buildGraph() {
  const graph = new StateGraph(GraphState)
    // Nodes
    .addNode("router", routerNode)
    .addNode("qualifying_agent", qualifyingAgent)
    .addNode("qualifying_tools", new ToolNode(qualifyingTools))
    .addNode("scheduling_agent", schedulingAgent)
    .addNode("scheduling_tools", new ToolNode(schedulingTools))

    // Entry -> Router
    .addEdge(START, "router")

    // Router dispatches to the correct agent based on opportunity.status
    .addConditionalEdges("router", routeByStage, {
      qualifying_agent: "qualifying_agent",
      scheduling_agent: "scheduling_agent",
      [END]: END,
    })

    // Qualifying agent: tool calls -> qualifying_tools -> qualifying_agent;
    // if opportunity.status moved off 'qualifying', re-route through the router
    // so the next-stage agent produces the user-facing reply in the same turn.
    .addConditionalEdges("qualifying_agent", makeAfterAgent('qualifying'), {
      tools: "qualifying_tools",
      handoff: "router",
      end: END,
    })
    .addEdge("qualifying_tools", "qualifying_agent")

    // Scheduling agent: tool calls -> scheduling_tools -> scheduling_agent;
    // on reset, status flips back to 'qualifying' and we re-route through router.
    .addConditionalEdges("scheduling_agent", makeAfterAgent('scheduling'), {
      tools: "scheduling_tools",
      handoff: "router",
      end: END,
    })
    .addEdge("scheduling_tools", "scheduling_agent")

  return graph.compile()
}
