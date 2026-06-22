# RS Inc Real Estate Multi-Agent Backend

## Tech Stack

- **Runtime**: Deno with TypeScript
- **Orchestration**: LangGraph (StateGraph with supervisor router pattern)
- **LLM**: Anthropic Claude via @langchain/anthropic (model: `claude-sonnet-4-6`)
- **Embeddings**: VoyageAI (`voyage-4-large`, 512 dims) via @langchain/community
- **Vector Store**: MongoDB Atlas Vector Search
- **Framework**: @danielfroz/sloth ^0.3.1 (CQRS + Oak)
- **DI**: @danielfroz/sloth container
- **Logging**: @danielfroz/slog (JSON structured logging)

## Architecture

```
START -> router -> qualifying_agent ----> router (loop)
                -> scheduling_agent ----> router (loop)
                -> END
```

### Pipeline Stages

1. **Qualifying** - Qualify customer: gather location, rent/buy intent, budget;
   help pick a property and confirm visit intent
2. **Scheduling** - Check availability, book visits, confirm the visit happened
   (terminal stage)

### Key Patterns

- Supervisor router (pure function) dispatches to stage agents based on
  `opportunity.status`
- Each agent is a ReAct loop (LLM -> tools -> LLM -> router)
- **No checkpointer**: graph state is ephemeral per request. Conversation state is
  persisted by the handler in the `opportunity` document + `message` history (the
  graph is invoked with the loaded messages/opportunity each turn)

### Bootstrap (sloth 0.3.1)

`src/main.ts` wires the app with sloth's service-discovery model:

```ts
const app = new Application({ framework: new OakFramework() })
app.Providers.discover()                       // register @Repository/@Service classes
await app.Inits.run(LogInit, EnvInit, ApikeysInit, LlmInit, EmbeddingsInit, MongoInit)
app.Handlers.pipeline({ after: [Middlewares.NotFound] })  // @Route handlers auto-included
await app.start({ port: 4000 })                // warmup validates the DI graph at boot
```

- **`@Repository(token)`** on `repos/mongo/*` implementations; `app.Providers.discover()`
  registers them (the `import '@/repos/mongo/index.ts'` side-effect in `main.ts` runs the decorators).
- **`Initializer` classes** in `inits/` run in order via `app.Inits.run(...)` for imperative I/O setup.
- **`@Route('/path')`** on each handler; `app.Handlers.pipeline({ after })` auto-inserts the
  discovered controllers (the `import '@/handlers/index.ts'` side-effect runs those decorators),
  with `NotFound` last. There is **no `/api` prefix**.
- `app.start()` runs warmup (eager DI resolution) by default — misconfigured wiring fails at boot.

## Project Structure

```
src/
  main.ts              # Entry: Application bootstrap (discover, inits, pipeline, start)
  types.ts             # DI tokens
  inits/               # Initializer classes: Env, Log, Apikeys, Llm, Embeddings, Mongo
  handlers/            # @Route CQRS handlers (auto-discovered)
    index.ts           # side-effect barrel (runs @Route decorators)
    chat/message/      # AddHandler (Cmd), ListHandler (Query)
    customer/          # CreateHandler (Cmd), ListHandler (Query)
    opportunity/       # ListHandler (Query)
    property/          # Create/Save/Delete (Cmd), List/Search (Query)
  middlewares/
    NotFound.ts        # 404 middleware (pipeline `after`)
  graph/
    state.ts           # GraphState (zod) + opportunity reducer
    graph.ts           # StateGraph assembly + compile (no checkpointer)
    router.ts          # Router node + conditional edges
  agents/
    qualifying.ts      # Qualification agent
    scheduling.ts      # Visit scheduling agent
    tools/             # propertySearch, visitCheckAvailability, visitBook,
                       #   respondQualifying, respondScheduling
  repos/
    *.ts               # repo interfaces (CustomerRepo, MessageRepo, ...)
    mongo/             # @Repository implementations with _doc() validators
  models/dtos/         # Customer, Message, Opportunity, Property, Visit
migrations/
  main.ts              # Reconciles collections, indexes, time series + vector index
  migration.ts         # connect()/index()/timeseriesCollection()/vectorIndex() helpers
```

## Persistence

- Repos use a private **`_doc()`** validator that checks required fields and returns the
  exact persisted shape (keeps the stored document consistent with the DTO).
- The **`message`** collection is a MongoDB **time series** collection
  (`timeField: created`, `metaField: meta` = `{ customer, opportunity }`,
  `granularity: 'seconds'`); `meta` is derived at write time and projected out on read.
- `migrations/main.ts` is idempotent: it reconciles indexes per collection and the
  `property_vector_index` Atlas vector index. Run it once before first use (and after
  index changes).

## Development

```bash
# First-time / after index changes: create collections, indexes, vector index
deno run -A ./migrations/main.ts

# Run in development mode (watch)
deno run -A ./src/main.ts
# Or use dev script (deno run --watch -A ./src/main.ts)
sh dev.sh

# Verify code compiles (always run before committing)
sh ./compile.sh
```

**Important:** Always verify code is functional by running `sh ./compile.sh`
after making changes. This compiles the project with
`deno compile -A --output bin/service ./src/main.ts` and catches type/import errors.

## Environment Variables (.env or .env.local)

- `ANTHROPIC_APIKEY` - Anthropic API key
- `VOYAGE_AI_APIKEY` - VoyageAI API key
- `MONGODB_URI` - MongoDB Atlas connection string
- `MONGODB_DATABASE` - Database name (default: `realstate`)

## API

The HTTP server listens on **port 4000** with no `/api` prefix. Routes are
auto-discovered from `@Route`-decorated CQRS handlers. The Next.js frontend proxies
its `/api/*` calls to these routes.

| Route | Type | Purpose |
|---|---|---|
| `POST /chat/message/add` | Command | Send a message; runs the agent graph, returns reply + stage + opportunity |
| `POST /chat/message/list` | Query | List messages for a customer/opportunity |
| `POST /customer/create` | Command | Create a customer |
| `POST /customer/list` | Query | List customers |
| `POST /opportunity/list` | Query | List opportunities (pipeline board) |
| `POST /property/create` | Command | Create a property (embedded for vector search) |
| `POST /property/save` | Command | Update a property |
| `POST /property/delete` | Command | Delete a property |
| `POST /property/list` | Query | List properties |
| `POST /property/search` | Query | Semantic property search (vector) |

Requests/responses follow sloth CQRS (`Command`/`Query` in, `CommandResult`/`QueryResult`
out). Example — `POST /chat/message/add`:

```json
// Request
{ "id": "uuid", "sid": "session-id", "sessionid": "conversation-id",
  "customer": { "id": "...", "name": "...", "mobile": "..." },
  "message": "I want to buy an apartment in Santiago" }

// Response
{ "id": "uuid", "sid": "session-id", "reply": "...", "stage": "qualifying",
  "opportunity": { ... } }
```
