import { checkSuite, evaluate, loadCases, parseMapping } from "./api.js";
const cases = loadCases();
const parseDocument = (text) => JSON.parse(text.replace(/^\uFEFF/, ""));
const field = (id) => document.getElementById(id);
const picker = field("scenario");
for (const s of cases) picker.add(new Option(s.id, s.id));
picker.add(new Option("All scenarios", "*"));
function showSample() {
  const scenario = cases.find((s) => s.id === picker.value);
  field("request").textContent = scenario
    ? scenario.prompt + " · " + scenario.now + " · " + scenario.timeZone
    : "Provide an object keyed by the 20 scenario IDs.";
  field("trace").value = JSON.stringify(
    scenario
      ? scenario.expected
      : Object.fromEntries(cases.map((s) => [s.id, s.expected])),
    null,
    2,
  );
  field("result").textContent = "Reference trace loaded.";
}
picker.addEventListener("change", showSample);
field("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const content = await file.text();
    const parsed = parseDocument(content);
    if (
      parsed &&
      typeof parsed === "object" &&
      cases.some((s) => Object.hasOwn(parsed, s.id))
    ) {
      picker.value = "*";
      showSample();
    }
    field("trace").value = content;
    field("result").textContent =
      "Trace loaded. Run the check to see the result.";
  } catch (error) {
    field("result").textContent = "Could not load JSON. " + error.message;
  }
});
field("form").addEventListener("submit", (e) => {
  e.preventDefault();
  try {
    const trace = parseDocument(field("trace").value);
    const mapping = parseMapping(parseDocument(field("mapping").value));
    const scenario = cases.find((s) => s.id === picker.value);
    const verdicts = scenario
      ? [evaluate(scenario, trace, mapping)]
      : checkSuite(trace, mapping);
    const fail = verdicts.filter((v) => !v.passed);
    const pre = document.createElement("pre");
    pre.textContent = fail.length
      ? fail.map((v) => v.id + "\n" + v.errors.join("\n")).join("\n\n")
      : "";
    field("result").textContent = fail.length
      ? fail.length + " failed / " + verdicts.length
      : verdicts.length + " passed";
    if (fail.length) field("result").append(pre);
  } catch (error) {
    field("result").textContent = "Invalid input. " + error.message;
  }
});
showSample();
