import scenarios from "../cases/calendar.json";
import { checkCases } from "../src/evaluator.ts";
export * from "../src/evaluator.ts";
export function loadCases() {
  return JSON.parse(JSON.stringify(scenarios));
}
export function checkSuite(traces, mapping = {}) {
  return checkCases(scenarios, traces, mapping);
}
