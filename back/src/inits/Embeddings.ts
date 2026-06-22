import { Types } from "@/types.ts";
import { container, Initializer } from "@danielfroz/sloth";
import { VoyageEmbeddings } from "@langchain/community/embeddings/voyage";

export class EmbeddingsInit implements Initializer {
  async init() {
    const log = container.resolve(Types.Log)
    const apiKey = container.resolve(Types.Apikeys.Voyageai)

    const embeddings = new VoyageEmbeddings({
      modelName: "voyage-4-large",
      apiKey,
      outputDimension: 512,
    })

    container.register(Types.Embeddings, { useValue: embeddings })
    log.info({ msg: 'Embeddings initialized', model: 'voyage-3' })
  }
}
