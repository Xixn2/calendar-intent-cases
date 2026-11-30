import { readFileSync } from "node:fs";
const reference = JSON.parse(
  readFileSync(new URL("../reference-traces.json", import.meta.url), "utf8"),
);

// An offline recording provider. A live adapter should run the agent against a
// reset test calendar and return its observed trace and final event list.
export default class RecordingProvider {
  id() {
    return "calendar-reference-recordings";
  }
  async callApi(_prompt, context) {
    return { output: reference[context.vars.caseId] };
  }
}
