import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [output, base = ""] = process.argv.slice(2);
if (!output || (base && !/^\/[a-zA-Z0-9-]+$/.test(base))) {
  throw new Error("Provide an output directory and a valid Pages base path.");
}

const [template, source, tipsData] = await Promise.all([
  readFile("site/index.html", "utf8"),
  readFile("site/assets/connect.js", "utf8"),
  readFile("tips.fa.json", "utf8")
]);
const { customers, businesses } = JSON.parse(tipsData);
const tips = [...customers, ...businesses];
const firstTip = tips[0].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const data = JSON.stringify(tips).replace(/</g, "\\u003c");

const page = template
  .replace(/<script src="\/assets\/connect\.js\?v=\d+" defer><\/script>/, "")
  .replace("<body>", '<body data-pages-base="' + base + '">')
  .replace(/((?:href|src)=")\/assets\//g, "$1" + base + "/assets/")
  .replace('<p id="nobati-tip"></p>', '<p id="nobati-tip">' + firstTip + "</p>")
  .replace("</body>", '<script type="application/json" id="pages-tips">' + data +
    "</script>\n<script>\n" + source + "\n</script>\n</body>");

await mkdir(output, { recursive: true });
await cp("site/assets", join(output, "assets"), { recursive: true });
await Promise.all([
  writeFile(join(output, "index.html"), page),
  writeFile(join(output, "404.html"), page),
  writeFile(join(output, ".nojekyll"), "")
]);
