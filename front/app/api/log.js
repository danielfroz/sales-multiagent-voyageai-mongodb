import { JsonLog } from "@danielfroz/slog";
export const glog = new JsonLog({ init: { service: 'front' } })