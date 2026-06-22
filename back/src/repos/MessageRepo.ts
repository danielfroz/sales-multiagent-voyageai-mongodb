import { Message } from "@/models/dtos/index.ts";

export interface MessageRepo {
  save(args: MessageRepo.Save): Promise<void>
  list(args: MessageRepo.List): Promise<Message[]>
}

export namespace MessageRepo {
  export interface Save {
    message: Message
  }

  export interface List {
    customer: string
    opportunity?: string
    since?: Date
  }
}
