import { writeFileSync } from "node:fs";
import { loadCases } from "../../dist/index.js";
const tests = loadCases().map(({ id, prompt, now, timeZone, before }) => ({
  description: id,
  vars: { caseId: id, utterance: prompt, now, timeZone, before },
}));
writeFileSync(
  new URL("./tests.json", import.meta.url),
  JSON.stringify(tests, null, 2) + "\n",
);
