import { Types } from "@/types.ts";
import { Command, CommandHandler, CommandResult, DI, Errors, Route } from "@danielfroz/sloth";

interface CreateCommand extends Command {
  customer: {
    id: string
    name: string
    mobile: string
  }
}

@Route('/customer/create')
export class CreateHandler implements CommandHandler<CreateCommand, CommandResult> {
  constructor(
    private readonly rcus = DI.inject(Types.Repos.Customer),
    private readonly log = DI.inject(Types.Log),
  ) {}

  async handle(cmd: CreateCommand): Promise<CommandResult> {
    if(!cmd)
      throw new Errors.ArgumentError('cmd')
    if(!cmd.customer)
      throw new Errors.ArgumentError('cmd.customer')
    if(!cmd.customer.id)
      throw new Errors.ArgumentError('cmd.customer.id')
    if(!cmd.customer.name)
      throw new Errors.ArgumentError('cmd.customer.name')
    if(!cmd.customer.mobile)
      throw new Errors.ArgumentError('cmd.customer.mobile')

    const { id, sid, customer } = cmd
    const log = this.log.child({ mod: 'customer.create', sid })

    await this.rcus.save({ customer })

    log.info({ msg: 'customer created' })

    return {
      id,
      sid,
    }
  }
}