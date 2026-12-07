import * as z from "zod";
import { model } from "./schema.ts";

export * from "./schema.ts";
export { loadModel, validateModel, type Issue, type IssueCode, type LoadResult } from "./validate.ts";
export { migrate } from "./migrate.ts";
export { diffModels, type Change, type Setting } from "./diff.ts";

/** JSON Schema of the current model version, for the open specification. */
export function modelJsonSchema(): unknown {
  return z.toJSONSchema(model, { io: "input" });
}
