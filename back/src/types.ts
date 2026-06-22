import { CustomerRepo, MessageRepo, OpportunityRepo, PropertyRepo, VisitRepo } from "@/repos/index.ts";
import { Log } from "@danielfroz/slog";
import { DI } from "@danielfroz/sloth";
import type { ChatAnthropic } from "@langchain/anthropic";
import type { VoyageEmbeddings } from "@langchain/community/embeddings/voyage";
import type { Db } from "mongodb";

export const Types = {
  Apikeys: {
    Anthropic: DI.Type<string>('Apikeys.Anthropic'),
    Voyageai: DI.Type<string>('Apikeys.Voyageai'),
    MongoUri: DI.Type<string>('Apikeys.MongoUri'),
  },
  Log: DI.Type<Log>('Log'),
  Llm: DI.Type<ChatAnthropic>('Llm'),
  Embeddings: DI.Type<VoyageEmbeddings>('Embeddings'),
  Mongo: {
    Db: DI.Type<Db>('Mongo.Db'),
  },
  Repos: {
    Customer: DI.Type<CustomerRepo>('Repos.Customer'),
    Message: DI.Type<MessageRepo>('Repos.Message'),
    Opportunity: DI.Type<OpportunityRepo>('Repos.Opportunity'),
    Property: DI.Type<PropertyRepo>('Repos.Property'),
    Visit: DI.Type<VisitRepo>('Repos.Visit'),
  }
}
