import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";

await build({
  entryPoints: ["web/api.js"],
  bundle: true,
  format: "esm",
  target: "es2020",
  outfile: "dist/browser.mjs",
});
const page = await build({
  entryPoints: ["web/page.js"],
  bundle: true,
  format: "iife",
  target: "es2020",
  write: false,
});
const html = await readFile("web/index.html", "utf8");
const css = await readFile("web/style.css", "utf8");
await writeFile(
  "dist/calendar.html",
  html
    .replace("/* INSERT_STYLE */", () => css)
    .replace("/* INSERT_SCRIPT */", () =>
      page.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"),
    ),
);
