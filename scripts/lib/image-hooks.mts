import type { LoadHook } from "node:module";
import { fileURLToPath } from "node:url";

/** Loads a local .webp file as a module whose default export is its absolute path. */
export const load: LoadHook = async (url, context, nextLoad) => {
  if (url.startsWith("file:") && url.endsWith(".webp")) {
    return {
      format: "module",
      shortCircuit: true,
      source: `export default ${JSON.stringify({ localFile: fileURLToPath(url) })};`,
    };
  }
  return nextLoad(url, context);
};
