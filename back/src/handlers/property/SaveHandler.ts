import { Property } from "@/models/dtos/index.ts";
import { Types } from "@/types.ts";
import { Command, CommandHandler, CommandResult, DI, Errors, Route } from "@danielfroz/sloth";

interface SaveCommand extends Command {
  property: Omit<Property, 'embeddings'>
}

@Route('/property/save')
export class SaveHandler implements CommandHandler<SaveCommand, CommandResult> {
  constructor(
    private readonly rprop = DI.inject(Types.Repos.Property),
    private readonly embeddings = DI.inject(Types.Embeddings),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(cmd: SaveCommand): Promise<CommandResult> {
    if(!cmd)
      throw new Errors.ArgumentError('cmd')
    if(!cmd.property)
      throw new Errors.ArgumentError('cmd.property')
    if(!cmd.property.id)
      throw new Errors.ArgumentError('cmd.property.id')

    const { id, sid, property } = cmd

    const log = this.log.child({ mod: 'property.save', sid })

    // Regenerate embeddings from updated property data
    const text = `${property.name} ${property.description} ${property.city} ${property.country} ${property.type} ${property.rooms} rooms ${property.size}m2 ${property.price}`
    const vector = await this.embeddings.embedQuery(text)

    await this.rprop.save({
      property: {
        ...property,
        embeddings: vector,
      },
    })

    log.info({ msg: 'property saved', propertyId: property.id })

    return {
      id,
      sid,
    }
  }
}
