import { Types } from "@/types.ts";
import { Command, CommandHandler, CommandResult, DI, Errors, Route } from "@danielfroz/sloth";

interface DeleteCommand extends Command {
  propertyId: string
}

@Route('/property/delete')
export class DeleteHandler implements CommandHandler<DeleteCommand, CommandResult> {
  constructor(
    private readonly rprop = DI.inject(Types.Repos.Property),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(cmd: DeleteCommand): Promise<CommandResult> {
    if(!cmd)
      throw new Errors.ArgumentError('cmd')
    if(!cmd.propertyId)
      throw new Errors.ArgumentError('cmd.propertyId')

    const { id, sid, propertyId } = cmd
    const log = this.log.child({ mod: 'property.delete', sid })

    await this.rprop.delete({ id: propertyId })

    log.info({ msg: 'property deleted', propertyId })

    return {
      id,
      sid,
    }
  }
}
