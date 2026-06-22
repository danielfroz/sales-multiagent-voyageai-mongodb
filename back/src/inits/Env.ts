import { Types } from "@/types.ts";
import { container, Initializer } from "@danielfroz/sloth";
import { load } from '@std/dotenv';
import { exists } from '@std/fs';

export class EnvInit implements Initializer {
  async init() {
    const log = container.resolve(Types.Log)
    const envpaths = ['.env', '.env.local']
    for(const envp of envpaths) {
      const valid = await exists(envp)
      if(valid) {
        await load({ envPath: envp, export: true })
        log.info({ msg: 'loaded .env file', envp })
      }
    }
  }
}
