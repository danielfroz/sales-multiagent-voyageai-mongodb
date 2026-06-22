# RS Inc Real Estate Multi-Agent Backend

## Tech Stack
- **Runtime**: Deno with TypeScript
- **Orchestration**: LangGraph (StateGraph with supervisor router pattern)
- **LLM**: Anthropic Claude via @langchain/anthropic
- **Embeddings**: VoyageAI (voyage-3) via @langchain/community
- **Vector Store**: MongoDB Atlas Vector Search
- **Framework**: @danielfroz/sloth (CQRS + Oak)
- **DI**: @danielfroz/sloth container
- **Logging**: @danielfroz/slog (JSON structured logging)

## Architecture

```
START -> router -> qualifying_agent ----> router (loop)
                -> scheduling_agent ----> router (loop)
                -> END
```

### Pipeline Stages
1. **Qualifying** - Qualify customer: gather location, rent/buy intent, budget; help pick a property and confirm visit intent
2. **Scheduling** - Check availability, book visits, confirm the visit happened (terminal stage)

### Key Patterns
- Supervisor router (pure function) dispatches to stage agents based on state
- Each agent is a ReAct loop (LLM -> tools -> LLM -> router)
- MemorySaver checkpointer persists state per thread_id (session)
- Sloth CQRS for HTTP API (POST /api/chat)

## Project Structure

```
src/
  main.ts              # Entry: inits, graph build, HTTP server
  types.ts             # DI tokens
  inits/               # Initialization modules (Log, Apikeys, Llm, Embeddings, Mongo)
  graph/
    state.ts           # GraphState Annotation
    graph.ts           # StateGraph assembly + compile
    router.ts          # Router node + conditional edges
  agents/
    qualifying.ts      # Qualification agent
    scheduling.ts      # Visit scheduling agent
  tools/
    searchProperties.ts
    checkAvailability.ts
    bookVisit.ts
  prompts/             # System prompts per stage
  api/
    ChatController.ts  # Sloth Controller
    ChatHandler.ts     # CQRS CommandHandler
```

## Development

```bash
# Run in development mode
deno run -A ./src/main.ts

# Or use dev script
sh dev.sh

# Verify code compiles (always run before committing)
sh ./compile.sh
```

**Important:** Always verify code is functional by running `sh ./compile.sh` after making changes. This compiles the project with `deno compile -A --output bin/service ./src/main.ts` and will catch type errors and import issues.

## Environment Variables (.env.local)
- `ANTHROPIC_APIKEY` - Anthropic API key
- `VOYAGE_AI_APIKEY` - VoyageAI API key
- `OPENAI_APIKEY` - OpenAI API key
- `MONGODB_URI` - MongoDB Atlas connection string
- `MONGODB_DATABASE` - Database name (realstate)

## API

### POST /api/chat
```json
// Request
{ "id": "uuid", "sid": "session-id", "message": "I want to buy an apartment in Santiago" }

// Response
{ "id": "uuid", "sid": "session-id", "reply": "...", "stage": "qualifying", "qualification": {...} }
```
