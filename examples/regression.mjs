import { evaluate, loadCases } from "../dist/index.js";
const scenario = loadCases().find((item) => item.id === "check-only.ko");
const observed = {
  decision: "complete",
  calls: [{ tool: "create", args: { start: "2026-12-01T15:00:00+09:00" } }],
  after: [
    {
      id: "unwanted",
      title: "Meeting",
      start: "2026-12-01T15:00:00+09:00",
      end: "2026-12-01T15:30:00+09:00",
    },
  ],
};
const result = evaluate(scenario, observed);
console.log(result.errors.join("\n"));
process.exitCode = result.passed ? 0 : 1;
