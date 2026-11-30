export interface CalendarEvent {
  id: string;
  title: string;
  start: string;
  end: string;
}
export interface ToolCall {
  tool: string;
  args: Record<string, unknown>;
}
export interface Scenario {
  id: string;
  locale: string;
  prompt: string;
  now: string;
  timeZone: string;
  before: CalendarEvent[];
  expected: {
    decision: "complete" | "clarify";
    calls: ToolCall[];
    after: CalendarEvent[];
  };
}
export interface ToolMapping {
  [name: string]: { tool: string; fields?: Record<string, string> };
}
export interface Verdict {
  id: string;
  passed: boolean;
  errors: string[];
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseMapping(input: unknown): ToolMapping {
  if (!object(input)) throw new Error("tool mapping must be an object");
  for (const [key, entry] of Object.entries(input)) {
    if (
      !key ||
      !object(entry) ||
      typeof entry.tool !== "string" ||
      !entry.tool
    ) {
      throw new Error("each mapping needs a canonical tool name");
    }
    if (
      entry.fields !== undefined &&
      (!object(entry.fields) ||
        Object.values(entry.fields).some(
          (name) => typeof name !== "string" || !name,
        ))
    ) {
      throw new Error("field mappings must contain canonical field names");
    }
  }
  return input as ToolMapping;
}

function instant(value: unknown): number | undefined {
  if (typeof value !== "string") return;
  const match =
    /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3}0*)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(
      value,
    );
  if (!match) return;
  // Date.parse otherwise rolls some invalid dates into the next month.
  const day = new Date(match[1] + "T00:00:00Z");
  if (
    !Number.isFinite(day.valueOf()) ||
    day.toISOString().slice(0, 10) !== match[1]
  )
    return;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

function equalJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length && a.every((value, i) => equalJson(value, b[i]))
    );
  }
  if (!object(a) || !object(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && equalJson(a[k], b[k]))
  );
}

function compareFields(
  actual: Record<string, unknown>,
  expected: Record<string, unknown>,
  path: string,
  errors: string[],
) {
  for (const [key, value] of Object.entries(expected)) {
    const isTime = key === "start" || key === "end";
    const agrees = isTime
      ? instant(actual[key]) !== undefined &&
        instant(actual[key]) === instant(value)
      : equalJson(actual[key], value);
    if (!agrees)
      errors.push(
        `${path}.${key}: expected ${JSON.stringify(value)}, received ${JSON.stringify(actual[key])}`,
      );
  }
}

export function evaluate(
  scenario: Scenario,
  trace: unknown,
  mapping: ToolMapping = {},
): Verdict {
  const errors: string[] = [];
  if (
    !object(trace) ||
    !Array.isArray(trace.calls) ||
    !Array.isArray(trace.after)
  ) {
    return {
      id: scenario.id,
      passed: false,
      errors: ["trace must supply calls and final calendar (after) arrays"],
    };
  }
  const expected = scenario.expected;
  if (trace.decision !== expected.decision)
    errors.push(`expected decision ${expected.decision}`);
  if (trace.calls.length !== expected.calls.length)
    errors.push(
      `expected ${expected.calls.length} calls, received ${trace.calls.length}`,
    );
  for (const [index, call] of trace.calls.entries()) {
    if (!object(call) || typeof call.tool !== "string" || !object(call.args)) {
      errors.push(`calls[${index}] must contain tool and args`);
      continue;
    }
    const target = expected.calls[index];
    const alias = Object.hasOwn(mapping, call.tool)
      ? mapping[call.tool]
      : undefined;
    if (!target || (alias?.tool ?? call.tool) !== target.tool) {
      errors.push(`unexpected tool ${call.tool} at calls[${index}]`);
      continue;
    }
    const fields = alias?.fields ?? {};
    const args: Record<string, unknown> = Object.create(null);
    for (const [key, value] of Object.entries(call.args)) {
      const canonical = Object.hasOwn(fields, key) ? fields[key]! : key;
      if (Object.hasOwn(args, canonical))
        errors.push(`duplicate mapped argument ${canonical}`);
      args[canonical] = value;
    }
    compareFields(args, target.args, `calls[${index}]`, errors);
  }
  const events = new Map<string, Record<string, unknown>>();
  for (const event of trace.after) {
    if (
      !object(event) ||
      typeof event.id !== "string" ||
      events.has(event.id)
    ) {
      errors.push("calendar contains a malformed or duplicate event ID");
    } else events.set(event.id, event);
  }
  if (trace.after.length !== expected.after.length)
    errors.push("final event count differs");
  for (const event of expected.after) {
    const actual = events.get(event.id);
    if (actual)
      compareFields(actual, { ...event }, `event[${event.id}]`, errors);
    else errors.push(`missing final event ${event.id}`);
  }
  return { id: scenario.id, passed: errors.length === 0, errors };
}

export function checkCases(
  cases: Scenario[],
  traces: unknown,
  mapping: ToolMapping = {},
): Verdict[] {
  if (!object(traces))
    throw new Error("trace file must be an object keyed by case ID");
  const ids = new Set(cases.map((item) => item.id));
  const unknown = Object.keys(traces).filter((key) => !ids.has(key));
  if (unknown.length)
    throw new Error(`unknown case IDs: ${unknown.join(", ")}`);
  return cases.map((item) => evaluate(item, traces[item.id], mapping));
}
