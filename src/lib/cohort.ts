import "server-only";
import { cache } from "react";
import { analyzeAll, classSummary } from "./analysis";
import { getDataset } from "./data";

/** Whole-class analysis, computed once per request. */
export const loadClass = cache(async () => {
  const ds = await getDataset();
  const all = analyzeAll(ds);
  return { ds, all, c: classSummary(all) };
});
