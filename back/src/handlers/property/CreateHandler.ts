import { Property } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { Command, CommandHandler, CommandResult, DI, Errors, Route } from "@danielfroz/sloth";

interface CreateCommand extends Command {
  property: Omit<Property, 'embeddings'>
}

@Route('/property/create')
export class CreateHandler implements CommandHandler<CreateCommand, CommandResult> {
  constructor(
    private readonly rprop = DI.inject(Types.Repos.Property),
    private readonly embeddings = DI.inject(Types.Embeddings),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(cmd: CreateCommand): Promise<CommandResult> {
    if(!cmd)
      throw new Errors.ArgumentError('cmd')
    if(!cmd.property)
      throw new Errors.ArgumentError('cmd.property')
    if(!cmd.property.id)
      throw new Errors.ArgumentError('cmd.property.id')
    if(!cmd.property.name)
      throw new Errors.ArgumentError('cmd.property.name')

    const { id, sid, property } = cmd
    const log = this.log.child({ mod: 'property.create', sid })

    // Generate embeddings from property description
    if((property as any)['embeddings'])
      delete (property as any)['embeddings']

    const vector = await this.embeddings.embedQuery(JSON.stringify(property))

    await this.rprop.save({
      property: {
        ...property,
        embeddings: vector,
      },
    })

    log.info({ msg: 'property created', propertyId: property.id })

    return {
      id,
      sid,
    }
  }
}
