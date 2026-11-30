import { evaluate, loadCases } from "../../dist/index.js";
const cases = new Map(loadCases().map((item) => [item.id, item]));
export default function assertCalendar(output, context) {
  const verdict = evaluate(cases.get(context.vars.caseId), output);
  return {
    pass: verdict.passed,
    score: Number(verdict.passed),
    reason: verdict.errors.join("; ") || "calendar matches",
  };
}
