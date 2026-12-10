import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const [output, base = ""] = process.argv.slice(2);
if (!output || (base && !/^\/[a-zA-Z0-9-]+$/.test(base))) {
  throw new Error("Provide an output directory and a valid Pages base path.");
}

const [template, source] = await Promise.all([
  readFile("site/index.html", "utf8"),
  readFile("site/assets/connect.js", "utf8")
]);

const page = template
  .replace(/<script src="\/assets\/connect\.js\?v=\d+" defer><\/script>/, "")
  .replace("<body>", '<body data-pages-base="' + base + '">')
  .replace(/((?:href|src)=")\/assets\//g, "$1" + base + "/assets/")
  .replace("</body>", "<script>\n" + source + "\n</script>\n</body>");

await mkdir(output, { recursive: true });
await cp("site/assets", join(output, "assets"), { recursive: true });
await Promise.all([
  writeFile(join(output, "index.html"), page),
  writeFile(join(output, "404.html"), page),
  writeFile(join(output, ".nojekyll"), "")
]);
