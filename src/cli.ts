#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { checkSuite, loadCases, parseMapping } from "./index.js";
import { parseArgs } from "node:util";

const usage =
  "calendar-intent-cases list | check TRACES.json [--map MAPPING.json] [--json]";
try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      map: { type: "string" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, filename] = positionals;
  if (values.help) console.log(usage);
  else if (command === "list" && positionals.length === 1)
    console.log(JSON.stringify(loadCases(), null, 2));
  else if (command === "check" && filename && positionals.length === 2) {
    const read = (path: string) =>
      JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    const out = checkSuite(
      read(filename),
      values.map ? parseMapping(read(values.map)) : {},
    );
    console.log(
      values.json
        ? JSON.stringify(out)
        : out
            .map((row) =>
              [row.passed ? "PASS" : "FAIL", row.id, ...row.errors].join(" "),
            )
            .join("\n"),
    );
    if (out.some((row) => !row.passed)) process.exitCode = 1;
  } else throw new Error(usage);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
