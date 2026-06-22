import { buildGraph } from "@/graph/graph.ts";
import { Opportunity } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { summarizeConversation } from "@/utils/summarizer.ts";
import { Command, CommandHandler, CommandResult, DI, Errors, Route } from "@danielfroz/sloth";
import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { v7 } from "@std/uuid";

const MESSAGE_WINDOW_SIZE = 8

export interface Customer {
  id: string
  name: string
  mobile: string
}

export interface AddCommand extends Command {
  sessionid: string
  customer: Customer
  message: string
}

export interface AddCommandResult extends CommandResult {
  reply: string
  stage: string
  opportunity?: Opportunity
}

// Singleton compiled graph
let _graph: ReturnType<typeof buildGraph> | null = null
function getGraph() {
  if(!_graph) {
    _graph = buildGraph()
  }
  return _graph
}

@Route('/chat/message/add')
export class AddHandler implements CommandHandler<AddCommand, AddCommandResult> {
  constructor(
    private readonly rmsg = DI.inject(Types.Repos.Message),
    private readonly ropp = DI.inject(Types.Repos.Opportunity),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(cmd: AddCommand): Promise<AddCommandResult> {
    if(!cmd)
      throw new Errors.ArgumentError('cmd')
    if(!cmd.id)
      throw new Errors.ArgumentError('cmd.id')
    const { id, sid, sessionid, customer, message } = cmd

    const log = this.log.child({ mod: 'chat.message.add', sid })

    if(!sessionid)
      throw new Errors.ArgumentError('sessionid is required')
    if(!customer?.id || !customer?.name || !customer?.mobile)
      throw new Errors.ArgumentError('customer.id, customer.name, and customer.mobile are required')
    if(!message)
      throw new Errors.ArgumentError('message is required')

    log.info({ msg: 'chat.MessageAdd', sessionid, customer: customer.name, message })

    const graph = getGraph()

    // Resolve the conversation's opportunity (stable id) for this turn.
    let opportunity = await this.ropp.get({ id: sessionid })
    if(!opportunity) {
      // Check if customer has an active (non-abandoned) opportunity to resume from...
      const existing = await this.ropp.getActiveByCustomer({ customer: customer.id })
      if(existing) {
        log.info({ msg: 'chat resuming', session: sessionid, opportunity: existing.id, status: existing.status })
        opportunity = existing
      }
      else {
        opportunity = {
          id: sessionid,
          customer,
          operation: undefined,
          location: undefined,
          budget: undefined,
          status: 'qualifying',
          created: new Date(),
          updated: new Date(),
        }
      }
    }

    // Store inbound message once — retries below must not duplicate it.
    await this.rmsg.save({
      message: {
        id,
        opportunity: opportunity.id,
        customer,
        role: 'human',
        content: message,
        created: new Date(),
      },
    })

    // Optimistic concurrency: a concurrent turn on the same conversation makes
    // ropp.save throw a 'conflict'. Reload fresh state and re-run the turn.
    const MAX_ATTEMPTS = 3
    for(let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      if(attempt > 1) {
        // A competing write won; reload the now-persisted opportunity (fresh version).
        opportunity = await this.ropp.get({ id: opportunity.id }) ?? opportunity
      }

      // Load only messages newer than the summary cursor — anything older is already in opportunity.summary.
      const unsummarized = await this.rmsg.list({
        customer: customer.id,
        opportunity: opportunity.id,
        since: opportunity.summaryUntilCreated ? new Date(opportunity.summaryUntilCreated) : undefined,
      })

      // Sliding window: keep the most recent N messages verbatim. Anything older is rolled into the summary.
      if(unsummarized.length > MESSAGE_WINDOW_SIZE) {
        const windowStart = unsummarized.length - MESSAGE_WINDOW_SIZE
        const toSummarize = unsummarized.slice(0, windowStart)
        log.info({ msg: 'summarizing evicted messages', count: toSummarize.length })
        const newSummary = await summarizeConversation(opportunity.summary ?? '', toSummarize)
        opportunity.summary = newSummary
        opportunity.summaryUntilCreated = toSummarize[toSummarize.length - 1].created
      }

      const recent = unsummarized.slice(Math.max(0, unsummarized.length - MESSAGE_WINDOW_SIZE))
      const messages: BaseMessage[] = recent.map(m =>
        m.role === 'human' ? new HumanMessage(m.content) : new AIMessage(m.content)
      )

      const result = await graph.invoke({
        messages,
        opportunity,
      })

      // Persist updated opportunity (version-guarded).
      try {
        await this.ropp.save({ opportunity: result.opportunity })
      }
      catch(e) {
        if(e instanceof Errors.CodeError && e.code === 'conflict' && attempt < MAX_ATTEMPTS) {
          log.info({ msg: 'chat.MessageAdd.conflict, retrying', attempt })
          continue
        }
        throw e
      }

      // Get the last AI message
      const aiMessages = result.messages.filter(
        // deno-lint-ignore no-explicit-any
        (m: any) => m._getType?.() === 'ai' || m.constructor?.name === 'AIMessage'
      )
      const lastAiMessage = aiMessages[aiMessages.length - 1]
      const reply = typeof lastAiMessage?.content === 'string'
        ? lastAiMessage.content
        : JSON.stringify(lastAiMessage?.content ?? '')

      // Store AI reply
      await this.rmsg.save({
        message: {
          id: v7.generate(),
          opportunity: result.opportunity.id,
          customer,
          role: 'ai',
          content: reply,
          stage: result.stage,
          created: new Date(),
        },
      })

      log.info({
        msg: 'chat.MessageAdd.reply',
        opportunity: opportunity.id,
        stage: result.stage,
        reply: reply.substring(0, 100)
      })

      return {
        id,
        sid,
        reply,
        stage: result.stage,
        opportunity: result.opportunity,
      }
    }

    // All attempts conflicted.
    log.error({ msg: 'conflict resolution problem', opportunity: opportunity?.id, attempts: MAX_ATTEMPTS })
    throw new Errors.CodeError('conflict', `opportunity could not be saved`)
  }
}
