import { JsonLog } from "@danielfroz/slog";
import { container, Initializer } from "@danielfroz/sloth";
import { Types } from "@/types.ts";

export class LogInit implements Initializer {
  async init() {
    const log = new JsonLog({ init: { service: 'back' }, level: 'DEBUG' })
    container.register(Types.Log, { useValue: log })
    log.info({ msg: 'log initialized' })
  }
}
