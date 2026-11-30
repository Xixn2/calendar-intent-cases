// The endpoint is owned by the application and runs against an isolated calendar.
export default class CalendarHttpProvider {
  constructor({ config = {} } = {}) {
    this.url = config.url ?? process.env.CALENDAR_AGENT_URL;
    if (
      !this.url ||
      !["http:", "https:"].includes(new URL(this.url).protocol)
    ) {
      throw new Error("Set CALENDAR_AGENT_URL to an HTTP(S) test endpoint");
    }
  }
  id() {
    return "calendar-agent-http";
  }
  async callApi(prompt, context) {
    const { caseId, now, timeZone, before } = context.vars;
    const response = await fetch(this.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
      body: JSON.stringify({
        caseId,
        locale: caseId.split(".").at(-1),
        prompt,
        now,
        timeZone,
        before,
      }),
    });
    if (!response.ok)
      return { error: "Test endpoint returned HTTP " + response.status };
    return { output: await response.json() };
  }
}
