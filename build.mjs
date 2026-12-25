import fs from "node:fs";
import { build } from "esbuild";
const read = (f) => fs.readFileSync("website/" + f, "utf8");
const math = fs
  .readFileSync("node_modules/katex/dist/katex.min.css", "utf8")
  .replace(
    /url\(fonts\/([^)]+\.woff2)\)/g,
    (_, f) =>
      "url(data:font/woff2;base64," +
      fs.readFileSync("node_modules/katex/dist/fonts/" + f).toString("base64") +
      ")",
  );
const js = (
  await build({
    entryPoints: ["website/app.tsx"],
    bundle: true,
    minify: true,
    write: false,
    define: {
      MEASUREMENTS: JSON.stringify(
        fs.readFileSync("experiments/measurements.csv", "utf8"),
      ),
      LESSONS: JSON.stringify(read("lessons.txt")),
      CPP: JSON.stringify(fs.readFileSync("cpp/mis.hpp", "utf8")),
      WORKER: JSON.stringify(read("engine.js") + "\n" + read("worker.js")),
    },
  })
).outputFiles[0].text;
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Solving Maximum Independent Set in Unit Disk Graphs</title><style>' +
    math +
    read("style.css") +
    '</style><body><div id="root"></div><script>' +
    js.replaceAll("</script", "<\\/script") +
    "</script></body></html>",
);
