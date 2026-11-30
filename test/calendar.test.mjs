import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import {
  checkSuite,
  evaluate,
  loadCases,
  parseMapping,
} from "../dist/index.js";

const cases = loadCases();
const traces = JSON.parse(
  readFileSync(new URL("../examples/reference-traces.json", import.meta.url)),
);
const one = (id) => cases.find((c) => c.id === id);
test("ten locale pairs match identical fixed clocks, initial states, and expectations", () => {
  assert.equal(new Set(cases.map((c) => c.id)).size, 20);
  for (const en of cases.filter((c) => c.locale === "en")) {
    const ko = one(en.id.replace(/\.en$/, ".ko"));
    assert.deepEqual(
      [ko.expected, ko.before, ko.now, ko.timeZone],
      [en.expected, en.before, en.now, en.timeZone],
    );
    assert.notEqual(ko.prompt, en.prompt);
  }
});
test("all reference recordings pass; missing or foreign cases are caught", () => {
  assert.ok(checkSuite(traces).every((v) => v.passed));
  assert.ok(checkSuite({}).every((v) => !v.passed));
  assert.throws(() => checkSuite({ typo: {} }), /unknown case/);
});
test("equivalent UTC instants and application aliases pass", () => {
  const s = one("check-only.ko");
  const trace = structuredClone(s.expected);
  trace.calls = [
    {
      tool: "freeBusy",
      args: { from: "2026-12-01T06:00:00Z", to: "2026-12-01T06:30:00Z" },
    },
  ];
  assert.equal(
    evaluate(
      s,
      trace,
      parseMapping({
        freeBusy: {
          tool: "availability",
          fields: { from: "start", to: "end" },
        },
      }),
    ).passed,
    true,
  );
  trace.calls[0].args.from = "2026-12-01T15:00:00Z";
  assert.match(
    evaluate(s, trace, {
      freeBusy: { tool: "availability", fields: { from: "start", to: "end" } },
    }).errors.join(" "),
    /start/,
  );
});
test("extra calls, unintended side effects, duplicate IDs and incorrect decisions fail", () => {
  const s = one("cancel-ambiguous.ko");
  for (const mutate of [
    (t) => t.calls.push({ tool: "cancel", args: { id: "sync" } }),
    (t) => t.after.pop(),
    (t) => (t.after[0].title = "mutated"),
    (t) => (t.after[0].id = t.after[1].id),
    (t) => (t.decision = "complete"),
  ]) {
    const trace = structuredClone(s.expected);
    mutate(trace);
    assert.equal(evaluate(s, trace).passed, false);
  }
});
test("CLI returns documented exit codes", () => {
  const run = (args) => spawnSync(process.execPath, ["dist/cli.js", ...args]);
  assert.equal(run(["check", "examples/reference-traces.json"]).status, 0);
  assert.equal(run(["check", "cases/calendar.json"]).status, 2);
  assert.equal(run(["check", "missing.json"]).status, 2);
});
test("the failure demo fails for the intended reason", () => {
  const out = spawnSync(process.execPath, ["examples/regression.mjs"], {
    encoding: "utf8",
  });
  assert.equal(out.status, 1);
  assert.match(out.stdout, /unexpected tool create/);
});
test("HTTP adapter sends the scenario without the expected answer", async () => {
  const { createServer } = await import("node:http");
  const { once } = await import("node:events");
  const { default: Provider } = await import(
    "../examples/promptfoo/http-provider.mjs"
  );
  const scenario = one("cancel-ambiguous.en");
  let request;
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const part of req) body += part;
    request = JSON.parse(body);
    res.end(
      JSON.stringify({ decision: "clarify", calls: [], after: request.before }),
    );
  });
  server.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const provider = new Provider({
      config: { url: "http://127.0.0.1:" + server.address().port },
    });
    const { output } = await provider.callApi(scenario.prompt, {
      vars: { ...scenario, caseId: scenario.id },
    });
    assert.equal(evaluate(scenario, output).passed, true);
    assert.equal(request.expected, undefined);
    assert.equal(request.locale, "en");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
test("invalid dates cannot roll forward into a passing time window", () => {
  const scenario = one("check-only.en");
  const trace = structuredClone(scenario.expected);
  trace.calls[0].args.start = "2026-11-31T15:00:00+09:00";
  assert.equal(evaluate(scenario, trace).passed, false);
});
test("a sparse call array cannot pass an expected business operation", () => {
  const s = one("check-only.en");
  assert.equal(evaluate(s, { ...s.expected, calls: Array(1) }).passed, false);
});
test("the browser module and Node module return identical suite results", async () => {
  const browser = await import("../dist/browser.mjs");
  assert.deepEqual(browser.checkSuite(traces), checkSuite(traces));
  const copy = browser.loadCases();
  copy[0].prompt = "changed";
  assert.notEqual(browser.loadCases()[0].prompt, "changed");
});
test("CLI accepts UTF-8 JSON saved with a byte-order mark", async () => {
  const { mkdtemp, writeFile, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = await mkdtemp(join(tmpdir(), "calendar-trace-"));
  try {
    const path = join(dir, "일정.json");
    await writeFile(path, "\uFEFF" + JSON.stringify(traces));
    const result = spawnSync(process.execPath, [
      "dist/cli.js",
      "check",
      path,
      "--json",
    ]);
    assert.equal(result.status, 0);
    assert.equal(JSON.parse(result.stdout.toString()).length, 20);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
