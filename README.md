# Calendar Intent Cases

English · [한국어](README.ko.md)

Regression tests for the tools a scheduling agent calls when its user speaks English or Korean. Twenty cases pair the same intent, calendar, clock and expected outcome across the two languages. The evaluator checks ordered calls, arguments, decisions and final calendar events.

For example, “내일 오후 3시부터 3시 반까지 비는지만 봐줘” should query availability from 06:00 to 06:30 UTC when the clock is November 30 in Seoul. Creating a meeting fails the test, even if the spoken reply sounds right.

## Get the source or install a release

To run the examples below, clone the repository and work from its root.

```sh
git clone https://github.com/Xixn2/calendar-intent-cases.git
cd calendar-intent-cases
```

To install the packaged tool in another project, download `xixn2-calendar-intent-cases-0.2.0.tgz` from [Releases](https://github.com/Xixn2/calendar-intent-cases/releases) and run this command in the download directory. The npm package requires Node.js 22 or later.

```sh
npm install ./xixn2-calendar-intent-cases-0.2.0.tgz
```

## Read a single trace

Select `check-only.ko` in the HTML page and paste the trace below. It checks 15:00–15:30 in Seoul on December 1 and leaves the test calendar empty. Then change `availability` to `create` and check again. The report identifies `calls[0]` as the unexpected operation. For the CLI, wrap traces in an object keyed by scenario ID, as in the [complete example](examples/reference-traces.json).

```json
{
  "decision": "complete",
  "calls": [
    {
      "tool": "availability",
      "args": {
        "start": "2026-12-01T15:00:00+09:00",
        "end": "2026-12-01T15:30:00+09:00"
      }
    }
  ],
  "after": []
}
```

## Check a trace in a browser

Open `dist/calendar.html` from a built checkout or the release bundle. Choose one scenario or **All scenarios**, paste or load JSON and select **Check trace**. The standalone file includes the cases and evaluator and works offline. To use it on a phone, serve the file from your own static host and open its address in the mobile browser.

A browser bundler can import `evaluate`, `checkSuite` and `loadCases` from `@xixn2/calendar-intent-cases/browser`. The Node entry point and browser build share the evaluator. To rebuild and exercise the page locally, run `npm run build`, `npx playwright install chromium firefox webkit` and `npm run test:browser`.

## Try the fixtures

From a source checkout with Node.js 22 or later:

```sh
npm ci
npm run build
node dist/cli.js check examples/reference-traces.json
node examples/regression.mjs
```

The first command after the build prints 20 passing cases. The last command demonstrates an unexpected booking and exits with status 1. To use the library in another project, run `npm pack` here and install the resulting tarball there. To list the full case definitions, run `node dist/cli.js list`.

## Test an application

1. Call `loadCases()`. For each case, reset a separate test calendar to `before`, inject `now` and `timeZone` into the agent's clock context, and send the localized `prompt`. Keep `expected` in the evaluator.
2. Record business tool calls in order and obtain `after` by reading the resulting test calendar. Record `decision` from the application's structured outcome, either `complete` or `clarify`. For a newly created event map its generated ID to the fixture ID `new-1`. Helper calls for clocks, authentication and logging belong outside the business trace.
3. Use `evaluate(scenario, trace, mapping)` for one case, or save an object keyed by all 20 IDs and run `calendar-intent-cases check traces.json --map mapping.json --json`. Each case reports its own differences.

A mapping translates application tool and argument names into the corpus vocabulary:

```json
{"getFreeBusy":{"tool":"availability","fields":{"timeMin":"start","timeMax":"end"}}}
```

Calls have the shape `{tool, args}`. Calendar events have `id`, `title`, `start` and `end`. Offset-bearing timestamps compare by instant, event order is immaterial, and duplicate IDs fail. Expected argument fields are checked. Add application-specific assertions for other fields that matter to your service. Clarification tests check the structured decision and preserved calendar state.

## Promptfoo

Use Node.js 22.22+ for the example. In the checkout, after building:

```sh
npx --yes --package promptfoo@0.126.0 promptfoo eval -c examples/promptfoo/promptfooconfig.yaml --no-cache --no-write
```

The example uses recorded reference outputs and needs no model credentials. To evaluate your agent, copy the example configuration beside the original, change the provider to `file://http-provider.mjs`, and set `CALENDAR_AGENT_URL` to your isolated test endpoint. It receives a JSON POST with `caseId`, `locale`, `prompt`, `now`, `timeZone` and `before`. Return the observed trace as JSON. The provider integration test runs this exchange against a local HTTP server. Use a fresh calendar per request because Promptfoo can run cases concurrently.

## Coverage and CI

Cases cover availability, create, move, cancellation, ambiguous cancellation, leap day, year rollover, daylight-saving changes, a named time zone and a window crossing midnight. The corpus is hand-authored and does not measure the accuracy of a particular model.

CLI exit codes are 0 for a passing suite, 1 for a failed or missing trace, and 2 for invalid input or usage. CI runs lint, typecheck, tests and packaging on Node.js 22 and 24 and exercises the offline Promptfoo configuration.

To contribute a locale or case, add a natural request to `cases/calendar.json`, preserve the intended operation and independently verify the expected date and time. Update the reference trace, regenerate the Promptfoo inputs with `node examples/promptfoo/generate.mjs`, and run `npm run lint && npm run typecheck && npm test`.

[MIT license](LICENSE) · [한국어 라이선스 안내](LICENSE.ko.md)
