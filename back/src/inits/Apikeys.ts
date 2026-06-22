import { Types } from '@/types.ts'
import { container, Errors, Initializer } from '@danielfroz/sloth'

export class ApikeysInit implements Initializer {
  async init() {
    const voyageai = Deno.env.get('VOYAGE_AI_APIKEY')
    if(!voyageai)
      throw new Errors.InitError('Missing VOYAGE_AI_APIKEY')
    container.register(Types.Apikeys.Voyageai, { useValue: voyageai })

    const anthropic = Deno.env.get('ANTHROPIC_APIKEY')
    if(!anthropic)
      throw new Errors.InitError('Missing ANTHROPIC_APIKEY')
    container.register(Types.Apikeys.Anthropic, { useValue: anthropic })

    const mongoUri = Deno.env.get('MONGODB_URI')
    if(!mongoUri)
      throw new Errors.InitError('Missing MONGODB_URI')
    container.register(Types.Apikeys.MongoUri, { useValue: mongoUri })
  }
}
