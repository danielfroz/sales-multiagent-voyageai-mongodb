import { Types } from "@/types.ts";
import { container, Initializer } from "@danielfroz/sloth";
import { ChatAnthropic } from "@langchain/anthropic";

export class LlmInit implements Initializer {
  async init() {
    const log = container.resolve(Types.Log)
    const apiKey = container.resolve(Types.Apikeys.Anthropic)

    const model = 'claude-sonnet-4-6'
    // const model = 'claude-sonnet-4-20250514'
    // const model = 'claude-haiku-4-5-20251001'

    const llm = new ChatAnthropic({
      model,
      temperature: 0.4,
      anthropicApiKey: apiKey,
    })

    container.register(Types.Llm, { useValue: llm })
    log.info({ msg: 'LLM initialized', model })
  }
}
