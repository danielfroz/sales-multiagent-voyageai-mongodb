import { Message } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { container } from "@danielfroz/sloth";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

const SUMMARIZER_SYSTEM_PROMPT = `You are a conversation summarizer for a real estate sales assistant.

You will receive:
- The PRIOR SUMMARY (may be empty on the first run).
- A list of NEW MESSAGES that have just been evicted from the live conversation window.

Produce an UPDATED summary that merges the prior summary with the new messages. The summary must preserve information that helps the assistant continue the conversation later, including:
- Customer preferences (style, neighborhood, must-haves, deal-breakers) and the reasoning behind them.
- Properties discussed, the customer's reaction to each, and any explicit comparisons.
- Open questions, follow-ups, or pending decisions.
- Concerns the customer has raised (budget, location trade-offs, schools, commute, etc.).
- Visit/booking attempts, results, and any agreed-upon next steps.

Do NOT include:
- Greetings, pleasantries, or low-information chit-chat.
- Repeats of facts already covered in the structured opportunity state (intent, location, budget, customer name/mobile, etc.).

Output ONLY the new summary text — one paragraph, no bullet lists, max 250 words, in English.`

export async function summarizeConversation(
  priorSummary: string,
  evicted: Message[],
): Promise<string> {
  if(evicted.length === 0) return priorSummary

  const llm = container.resolve(Types.Llm)

  const transcript = evicted
    .map(m => `${m.role === 'human' ? 'Customer' : 'Assistant'}: ${m.content}`)
    .join('\n')

  const userContent = `PRIOR SUMMARY:\n${priorSummary || '(empty)'}\n\nNEW MESSAGES:\n${transcript}`

  const response = await llm.invoke([
    new SystemMessage(SUMMARIZER_SYSTEM_PROMPT),
    new HumanMessage(userContent),
  ])

  return typeof response.content === 'string'
    ? response.content.trim()
    : JSON.stringify(response.content)
}
