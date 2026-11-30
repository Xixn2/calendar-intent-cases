import { readFileSync } from "node:fs";
import {
  checkCases,
  type Scenario,
  type ToolMapping,
  type Verdict,
} from "./evaluator.js";
export * from "./evaluator.js";

export function loadCases(): Scenario[] {
  return JSON.parse(
    readFileSync(new URL("../cases/calendar.json", import.meta.url), "utf8"),
  );
}

export function checkSuite(
  traces: unknown,
  mapping: ToolMapping = {},
): Verdict[] {
  return checkCases(loadCases(), traces, mapping);
}
