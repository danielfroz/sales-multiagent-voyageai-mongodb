# Sales Multi-Agent Demo — Voyage AI + MongoDB

A multi-agent demo for real-estate sales. A customer chats with an AI agent that
**qualifies** them (rent/buy, location, budget), helps them **pick a property**
via semantic search, and **schedules a visit** — while the sales team watches
the pipeline move across a kanban board in real time.

Built with **LangGraph** (a supervisor router dispatching to a _qualifying_ and
a _scheduling_ agent), **Anthropic Claude**, **Voyage AI** embeddings, and
**MongoDB Atlas Vector Search**.

> This is a demo: API security, auth, and similar production concerns are
> intentionally left out for code clarity.

The repo has two services:

| Service     | Stack                                                              | Port     | Path     |
| ----------- | ------------------------------------------------------------------ | -------- | -------- |
| Backend API | Deno + TypeScript + LangGraph + Claude + Voyage AI + MongoDB Atlas | **4000** | `back/`  |
| Frontend    | Next.js                                                            | **3000** | `front/` |

## Architecture

```mermaid
flowchart LR
    Browser([Browser])
    subgraph Frontend["Next.js · :3000"]
        Proxy["/api/* proxy"]
    end
    subgraph Backend["Deno API · :4000"]
        API["LangGraph supervisor<br/>+ stage agents"]
    end
    Mongo[("MongoDB Atlas<br/>Vector Search")]
    Claude["Anthropic Claude<br/>(LLM)"]
    Voyage["Voyage AI<br/>(embeddings)"]

    Browser --> Proxy
    Proxy -->|HTTP| API
    API --> Mongo
    API --> Claude
    API --> Voyage
```

The frontend never calls the backend directly: it proxies `/api/*` to the Deno
service using the `BACK_SERVICE_*` env vars (see below).

Inside the backend, a LangGraph supervisor routes each turn to the right stage
agent:

```mermaid
flowchart TD
    Supervisor{{"Supervisor<br/>(router)"}}
    Qualify["Qualifying agent<br/>rent/buy · location · budget"]
    Schedule["Scheduling agent<br/>availability · booking"]

    Supervisor -->|needs qualifying| Qualify
    Supervisor -->|ready to book| Schedule
    Qualify -.->|qualified| Supervisor
    Schedule -.->|booked| Supervisor
```

## Guardrails — scoped database access

The LLM never issues raw database queries. It can only reach MongoDB through a
fixed set of **typed, predefined tools**, which keeps data access scoped and safe:

- **Typed tool schemas (zod).** Each tool exposes a narrow, validated interface.
  `property_search`, for example, only accepts `query`, `type`
  (`renting`/`selling`), `maxBudget`, and `city` — the model can't pass raw
  filters, operators, or collection names.
- **The repo builds the query, not the model.** The Mongo repository assembles
  the `$vectorSearch` filter from those typed params only (`type`, `price <=
  budget`). The model's free-text `query` is used solely to compute the
  embedding, never as a query operator.
- **Bounded results.** Searches run with a fixed `numCandidates`/`limit`, and
  internal fields (`embeddings`, `_id`) are projected out — no way to pull the
  whole collection or leak internal data.

The net effect: the agent is boxed into a small, parameterized set of operations
against the database and cannot discover or reach anything outside them.

## Scope & limitations

This project is **not** a full implementation. It's meant to illustrate the
important concepts for building this kind of solution — multi-agent
orchestration with LangGraph (supervisor → stage agents), semantic property
matching with Voyage AI + Atlas Vector Search, and modeling a sales pipeline as
agent-driven state — and deliberately stubs out the rest so the core ideas stay
readable.

Known simplifications:

- **Scheduling has no calendar and no agent availability.** `check_availability`
  returns a fixed set of daily slots (09:00–12:00 and 14:00–17:00, hard-coded in
  `back/src/agents/tools/visitCheckAvailability.ts`), minus any slots already
  booked for that property. There's no business-hours / weekend / holiday logic
  and no real availability source.
- **The accompanying agent is hard-coded.** Every booked visit is assigned to a
  single fixed agent (`Maria Garcia` / `agent-001` in `visitBook.ts`) — there's
  no agent roster, load balancing, or per-agent calendar.
- **Conflict checks are property-level only** — a slot counts as taken if any
  visit exists for that property at that date/time, not per agent or per
  customer.
- **No auth/security** (as noted above) and no concurrency control on writes —
  left out for clarity.

These are exactly the places you'd swap in real integrations (a calendar/CRM, an
agent-availability service, etc.) when moving beyond the demo.

## Prerequisites

- **Deno** 2.x — https://deno.com
- **Node.js** + npm (or bun) — for the frontend
- A **MongoDB Atlas** cluster with **Vector Search** enabled
- API keys: **Anthropic** (Claude) and **Voyage AI** (embeddings)

## 1. Backend (`back/`, port 4000)

Create `back/.env` or `back/.env.local` (the latter is git-ignored, so it's the
safer choice):

```bash
ANTHROPIC_APIKEY=sk-ant-...
VOYAGE_AI_APIKEY=pa-...
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net
MONGODB_DATABASE=realstate
```

Run the migration once to create collections, indexes, the `message` time series
collection, and the `property_vector_index` Atlas vector index:

```bash
cd back
sh ./migrate.sh
```

Start the API:

```bash
sh ./dev.sh      # watch mode
```

The API listens on **http://localhost:4000**.

## 2. Frontend (`front/`, port 3000)

Create `front/.env.local` so the Next.js gateway can reach the backend:

```bash
BACK_SERVICE_PROTO=http
BACK_SERVICE_HOST=localhost
BACK_SERVICE_PORT=4000
```

Install dependencies and start the dev server (npm shown; bun works too):

```bash
cd front
npm install
npm run dev
```

Open **http://localhost:3000**.

## Demo walkthrough

Start the **backend first**, then the frontend, then open http://localhost:3000.

### Step 1 — Seed some properties (Administration)

1. On the landing page choose **Administration**.
2. Click **Properties**.
3. Click **Add** and fill the form: _Name_, _Owner_, _Type_ (Renting/Selling),
   _City_, _Country_, _Rooms_, _Size (m²)_, _Price_. Save.
4. Add a few properties across different cities/types — each one is embedded
   with Voyage AI so the agent can find it via semantic search.

### Step 2 — Create and select a customer

1. From the landing page choose **Customers**.
2. On the **Select Customer** screen click **Add**, enter a _name_ and _phone_,
   and save.
3. Click the customer card to select it — this opens the **Chat**.

### Step 3 — Chat with the agent

In the chat, talk as the customer, e.g.:

> "I want to rent a 2-bedroom apartment in Santiago, budget around 1,500 a
> month."

The agent will:

- **Qualify** — confirm operation (rent/buy), location, and budget.
- **Search** — semantically match your criteria against the seeded properties
  and help you pick one.
- **Schedule** — once you confirm interest, check availability and book a visit,
  then confirm it.

### Step 4 — Watch the pipeline (Administration → Opportunities)

Open **Administration → Opportunities** for a kanban board with three columns —
**Qualifying → Scheduling → Completed** — that auto-refreshes every ~5 seconds.
As you chat, the customer's opportunity moves across the board.

## Troubleshooting

- **Start the backend before the frontend** — the frontend proxies to `:4000`;
  calls fail if it isn't up.
- **Semantic search returns nothing at first** — the Atlas vector index can take
  a minute to finish building after the migration; wait until it's `READY`.
- **Ports busy** — `4000` (backend) and `3000` (frontend) must be free.
- **Missing collections/indexes** — re-run `sh ./migrate.sh` (it's idempotent).

## More

See [`back/CLAUDE.md`](back/CLAUDE.md) for backend architecture, routes, and
conventions.

## License

[MIT](LICENSE) © Daniel Froz
