const ready = Engine();
onmessage = async ({ data: d }) => {
  const m = await ready;
  const start = performance.now();
  const r = d.gen
    ? m.ccall(
        "sample",
        "string",
        ["number", "number", "number", "number"],
        d.gen,
      )
    : m.ccall(
        "run",
        "string",
        ["string", "string", "number", "number", "number"],
        d.args,
      );
  postMessage({ r: JSON.parse(r), ms: performance.now() - start });
};
