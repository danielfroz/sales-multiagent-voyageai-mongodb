import { LogInit } from "@/inits/index.ts";
import { Types } from "@/types.ts";
import { container } from "@danielfroz/sloth";
import { connect, index, timeseriesCollection, vectorIndex } from "./migration.ts";

async function run() {
  await new LogInit().init()
  const log = container.resolve(Types.Log)

  await connect()

  log.info({ collection: 'message' })
  // Time series collection: append-only chat log, time-ordered by `created`.
  // metaField `meta` = { customer: <customer.id>, opportunity }. 1h bucket span,
  // minute rounding. Time series collections cannot have unique indexes.
  // 'seconds' granularity → 1-hour max bucket span (standard, no custom bucket params).
  await timeseriesCollection('message', {
    timeField: 'created',
    metaField: 'meta',
    granularity: 'seconds',
  })
  await index('message', [
    { keys: { 'meta.opportunity': 1, created: 1 } },
    { keys: { 'meta.customer': 1, created: 1 } },
  ])

  log.info({ collection: 'customer' })
  await index('customer', [
    { keys: { id: 1 }, options: { unique: true } },
    { keys: { name: 1 } },
  ])

  log.info({ collection: 'property' })
  await index('property', [
    { keys: { id: 1 }, options: { unique: true } },
    { keys: { name: 1 } },
  ])

  log.info({ collection: 'opportunity' })
  await index('opportunity', [
    { keys: { id: 1 }, options: { unique: true } },
    { keys: { 'customer.id': 1, updated: -1, status: 1 } },
    { keys: { updated: -1 } },
  ])

  log.info({ collection: 'visit' })
  await index('visit', [
    { keys: { id: 1 }, options: { unique: true } },
    { keys: { 'property.id': 1, date: 1, time: 1 } },
    { keys: { 'customer.id': 1, date: 1, time: 1 } },
  ])

  log.info({ collection: 'property', vectorIndex: 'property_vector_index' })
  await vectorIndex('property', 'property_vector_index', {
    fields: [
      { type: 'vector', path: 'embeddings', numDimensions: 512, similarity: 'dotProduct' },
      { type: 'filter', path: 'type' },
      { type: 'filter', path: 'country' },
      { type: 'filter', path: 'price' },
    ],
  })

  log.info({ msg: 'migration complete' })
  Deno.exit(0)
}

run()
