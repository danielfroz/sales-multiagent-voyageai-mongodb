import '@/repos/mongo/index.ts'   // side-effect: run @Repository decorators
import '@/handlers/index.ts'      // side-effect: run @Route decorators
import * as Middlewares from "@/middlewares/index.ts";
import { ApikeysInit, EmbeddingsInit, EnvInit, LlmInit, LogInit, MongoInit } from "@/inits/index.ts";
import { Types } from "@/types.ts";
import { Application, container } from "@danielfroz/sloth";
import { OakFramework } from "@danielfroz/sloth/oak";

try {
  const app = new Application({ framework: new OakFramework() })

  // Register @Repository/@Service decorated classes discovered via the barrel imports.
  app.Providers.discover()

  // Ordered imperative bootstrap (log first, then env so Apikeys can read it, then clients).
  await app.Inits.run(LogInit, EnvInit, ApikeysInit, LlmInit, EmbeddingsInit, MongoInit)

  // pipeline() auto-inserts the @Route-discovered controllers (discover defaults on),
  // so NotFound runs last with no manual controller wiring.
  app.Handlers.pipeline({ after: [Middlewares.NotFound] })

  const log = container.resolve(Types.Log)
  app.app.addEventListener('listen', ({ port }: { port: string }) => {
    log.info({ msg: 'server started', port })
  })

  const port = 4000
  await app.start({ port })   // warmup (default) validates the dependency graph at boot
}
catch(error: Error | unknown) {
  try {
    const log = container.resolve(Types.Log)
    if(error instanceof Error) {
      log.error({ msg: 'error caught', message: error.message, stack: error.stack })
    }
    else {
      log.error({ msg: 'error caught', error })
    }
  }
  catch {
    console.error('error caught', error)
  }
  Deno.exit(1)
}
