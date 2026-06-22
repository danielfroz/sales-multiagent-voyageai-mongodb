/**
 * Migration helpers.
 *
 * - connect(): one-time MongoDB connection. Stores the Db handle in module-level
 *   scope so subsequent index() / vectorIndex() calls don't need it threaded through.
 * - index(): reconciles regular indexes for a collection. Creates missing,
 *   drops orphans, replaces ones whose options changed.
 * - vectorIndex(): reconciles a named Atlas vector search index. Drops and
 *   recreates only when the definition has actually changed.
 */
import { ApikeysInit, MongoInit } from "@/inits/index.ts";
import { Types } from "@/types.ts";
import { container } from "@danielfroz/sloth";
import { load } from "@std/dotenv";
import { exists } from "@std/fs";
import type { Collection, CreateIndexesOptions, Db, TimeSeriesCollectionOptions } from "mongodb";

let _db: Db | null = null

function db(): Db {
  if (!_db) throw new Error('migration not connected — call connect() first')
  return _db
}

function log() {
  return container.resolve(Types.Log)
}

export async function connect(): Promise<void> {
  const envpaths = ['.env', '.env.local']
  for (const envp of envpaths) {
    if (await exists(envp)) {
      await load({ envPath: envp, export: true })
    }
  }

  await new ApikeysInit().init()
  await new MongoInit().init()

  _db = container.resolve(Types.Mongo.Db)
  log().info({ msg: 'mongo connected', database: _db.databaseName })
}

export interface IndexSpec {
  keys: Record<string, 1 | -1>
  options?: CreateIndexesOptions
}

export async function index(collection: string, specs: IndexSpec[]): Promise<void> {
  const coll = db().collection(collection)
  const l = log().child({ mod: 'migration.index', collection })

  // ensures a regular collection exists before reconciling indexes. Skipped when
  // it already exists (e.g. a time series collection created earlier).
  if (!(await collectionExists(collection))) {
    await db().createCollection(collection)
  }

  const existing = (await coll.listIndexes().toArray()).filter(e => e.name !== '_id_')

  // Map of canonical-keys -> spec. We delete entries as they are matched to
  // existing indexes; whatever remains is "to create".
  const desired = new Map<string, IndexSpec>(
    specs.map(s => [canon(s.keys), s]),
  )


  for (const ex of existing) {
    const exKey = canon(ex.key)
    const spec = desired.get(exKey)
    if (!spec) {
      l.info({ msg: 'dropping orphan', name: ex.name, keys: ex.key })
      await coll.dropIndex(ex.name)
      continue
    }
    if (!optionsMatch(ex, spec.options ?? {})) {
      l.info({ msg: 'replacing (options changed)', name: ex.name, keys: ex.key })
      await coll.dropIndex(ex.name)
      // leave in `desired` so it gets recreated below
      continue
    }
    l.info({ msg: 'up to date', name: ex.name, keys: ex.key })
    desired.delete(exKey)
  }

  for (const [, spec] of desired) {
    l.info({ msg: 'creating', keys: spec.keys, options: spec.options })
    await coll.createIndex(spec.keys, spec.options ?? {})
  }
}

async function collectionExists(name: string): Promise<boolean> {
  const found = await db().listCollections({ name }).toArray()
  return found.length > 0
}

/**
 * Idempotently creates a time series collection. If a non-time-series collection
 * of the same name already exists it is DROPPED and recreated (time series
 * creation is not in-place) — this discards that collection's documents.
 */
export async function timeseriesCollection(
  collection: string,
  timeseries: TimeSeriesCollectionOptions,
): Promise<void> {
  const l = log().child({ mod: 'migration.timeseries', collection })
  const existing = await db().listCollections({ name: collection }).toArray()
  if (existing.length > 0) {
    const type = (existing[0] as { type?: string }).type
    if (type === 'timeseries') {
      l.info({ msg: 'up to date (time series)' })
      return
    }
    l.info({ msg: 'dropping non-time-series collection to recreate as time series (data discarded)', type })
    await db().collection(collection).drop()
  }
  l.info({ msg: 'creating time series collection', timeseries })
  await db().createCollection(collection, { timeseries })
}

export async function vectorIndex(
  collection: string,
  name: string,
  definition: { fields: Array<Record<string, unknown>> },
): Promise<void> {
  const coll = db().collection(collection)
  const l = log().child({ mod: 'migration.vectorIndex', collection, name })

  let existing: Array<{ name: string; latestDefinition?: unknown; status?: string }> = []
  try {
    existing = await coll.listSearchIndexes().toArray()
  }
  catch (e) {
    l.info({ msg: 'no existing search indexes (or unsupported on this cluster)', error: (e as Error).message })
  }

  const found = existing.find(idx => idx.name === name)

  if (found) {
    const desiredCanon = canon(definition)
    const existingCanon = canon(found.latestDefinition ?? {})
    if (desiredCanon === existingCanon) {
      l.info({ msg: 'up to date' })
      return
    }
    l.info({ msg: 'replacing (definition changed)' })
    await coll.dropSearchIndex(name)
    await waitForIndexDrop(coll, name)
  }
  else {
    l.info({ msg: 'creating' })
  }

  await coll.createSearchIndex({
    name,
    type: 'vectorSearch',
    definition,
  })
  await waitForIndexReady(coll, name)
  l.info({ msg: 'ready' })
}

// ---- internal helpers ----

function canon(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(canon).join(',') + ']'
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(obj[k])).join(',') + '}'
}

function optionsMatch(existing: { unique?: boolean }, desired: CreateIndexesOptions): boolean {
  const existingUnique = !!existing.unique
  const desiredUnique = !!desired.unique
  return existingUnique === desiredUnique
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

async function waitForIndexDrop(coll: Collection, name: string): Promise<void> {
  for (let i = 0; i < 30; i++) {
    const indexes = await coll.listSearchIndexes().toArray()
    if (!indexes.find((idx: { name: string }) => idx.name === name)) return
    await sleep(2000)
  }
  throw new Error(`Timeout waiting for index ${name} to be dropped`)
}

async function waitForIndexReady(coll: Collection, name: string): Promise<void> {
  for (let i = 0; i < 60; i++) {
    const indexes = await coll.listSearchIndexes().toArray()
    const found = indexes.find((idx: { name: string }) => idx.name === name)
    if ((found as { status?: string })?.status === 'READY') return
    await sleep(2000)
  }
  throw new Error(`Timeout waiting for index ${name} to be ready`)
}
