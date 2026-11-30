import test from "node:test";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { loadCases } from "../dist/index.js";

const engines = { chromium, firefox, webkit };
if (process.env.TEST_EDGE) engines.edge = chromium;
if (process.env.TEST_CHROME) engines.chrome = chromium;
for (const [name, engine] of Object.entries(engines)) {
  test(
    name + " checks a full suite and identifies an unwanted booking offline",
    async () => {
      const browser = await engine.launch(
        name === "edge"
          ? { channel: "msedge" }
          : name === "chrome"
            ? { channel: "chrome" }
            : {},
      );
      try {
        const page = await browser.newPage({
          viewport: { width: 375, height: 812 },
          hasTouch: true,
        });
        await page.goto(new URL("../dist/calendar.html", import.meta.url).href);
        await page.context().setOffline(true);
        const select = page.getByLabel("Scenario", { exact: true });
        const run = page.getByRole("button", { name: "Check trace" });
        await select.selectOption("*");
        await run.click();
        assert.equal(await page.locator("#result").innerText(), "20 passed");
        await select.selectOption("check-only.ko");
        const trace = structuredClone(
          loadCases().find((c) => c.id === "check-only.ko").expected,
        );
        trace.calls[0].tool = "create";
        await page.locator("#trace").fill(JSON.stringify(trace));
        await run.click();
        assert.match(
          await page.locator("#result").innerText(),
          /unexpected tool create/,
        );
        await page.locator("#trace").fill("invalid json");
        await run.click();
        assert.match(
          await page.locator("#result").innerText(),
          /Invalid input/,
        );
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
        );
      } finally {
        await browser.close();
      }
    },
  );
}
