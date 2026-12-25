import React, { useState } from "react";
declare const MEASUREMENTS: string;
const ids = ["A", "B1", "B2", "C", "D", "E", "F", "G"];
const labels = [
  "Minimum degree",
  "Fixed grid",
  "Grid PTAS",
  "Periodic strips",
  "Local search",
  "Neighborhood PTAS",
  "Branch & reduce",
  "Adaptive strips",
];
const rows = MEASUREMENTS.trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [k, n, seed, id, status, size, ms, opt, ratio, quality, heap] =
      line.split(",");
    return {
      kind: +k,
      n: +n,
      seed: +seed,
      id,
      ok: status === "ok",
      size: +size,
      ms: +ms,
      opt: +opt,
      ratio: +ratio,
      quality: +quality,
      heap: +heap / 1024,
    };
  });
type Rows = typeof rows;
const metrics = [
  "Mean quality (%)",
  "Mean OPT / ALG",
  "Median time (ms)",
  "Median peak heap (KiB)",
  "Mean disks selected",
  "Completed / attempted",
];
function cell(records: Rows, idx: number) {
  const valid = records.filter((r) => r.ok && (idx > 1 || r.opt > 0));
  if (idx === 5) return valid.length + " / " + records.length;
  if (!valid.length) return "—";
  const v = valid
    .map((r) => [100 * r.quality, r.ratio, r.ms, r.heap, r.size][idx])
    .sort((a, b) => a - b);
  const mid = Math.floor(v.length / 2);
  const value =
    idx === 2 || idx === 3
      ? (v[mid] + v[v.length - 1 - mid]) / 2
      : v.reduce((a, b) => a + b, 0) / v.length;
  return value.toFixed([2, 3, 4, 2, 1][idx]);
}
function Table({ headers, body }: { headers: string[]; body: string[][] }) {
  return (
    <div className="scrollTable" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th scope="col" key={h}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map(([h, ...vals]) => (
            <tr key={h}>
              <th scope="row">{h}</th>
              {vals.map((v, j) => (
                <td key={j}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const sizes = [41, 82, 164, 328, 492];
function Matrix({ names, bySize }: { names: string[]; bySize: boolean }) {
  const [metric, setMetric] = useState(bySize ? 2 : 0),
    [filter, setFilter] = useState(-1);
  const groups = bySize ? sizes.map(String) : names;
  const options = bySize ? names : sizes.map(String);
  const sub = rows.filter(
    (r) => filter < 0 || (bySize ? r.kind === filter : r.n === sizes[filter]),
  );
  return (
    <section>
      <h2>{bySize ? "Results by input size" : "Results by distribution"}</h2>
      <div className="resultFields">
        <label>
          Measure{" "}
          <select value={metric} onChange={(e) => setMetric(+e.target.value)}>
            {metrics.map((m, i) => (
              <option value={i} key={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          {bySize ? "Distribution" : "Points"}{" "}
          <select value={filter} onChange={(e) => setFilter(+e.target.value)}>
            <option value={-1}>All</option>
            {options.map((m, i) => (
              <option value={i} key={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Table
        headers={[bySize ? "Points" : "Distribution", ...ids]}
        body={groups.map((name, i) => {
          const s = sub.filter((r) =>
            bySize ? r.n === sizes[i] : r.kind === i,
          );
          return [
            name,
            ...ids.map((id) =>
              cell(
                s.filter((r) => r.id === id),
                metric,
              ),
            ),
          ];
        })}
      />
      <p className="caption">
        {metric === 0
          ? "Quality is 100 × ALG / OPT. Higher is better."
          : metric === 1
            ? "A ratio of 1 means the algorithm found an optimum. Lower is better."
            : metric === 2
              ? "Times include graph construction and solving. Each completed input contributes one native timing."
              : metric === 3
                ? "Peak live C++ heap allocation during graph construction and solving. Stack and runtime overhead are excluded."
                : metric === 4
                  ? "Each entry averages the sizes returned on completed inputs."
                  : "The denominator includes all attempts, including timeouts."}{" "}
        {metric < 2
          ? "Only inputs with a certified optimum contribute."
          : metric !== 5
            ? "Timeouts are omitted."
            : ""}{" "}
        A dash means no eligible runs.
      </p>
    </section>
  );
}
export function Results({ names }: { names: string[] }) {
  return (
    <div className="results">
      <h1>Experimental results</h1>
      <p>
        We tested eight algorithms on 115 inputs across nine distributions. Each
        input contained 41, 82, 164, 328 or 492 points. The exact solver
        certified an optimum for 109 inputs.
      </p>
      <a
        className="csv"
        download="measurements.csv"
        href={"data:text/csv;charset=utf-8," + encodeURIComponent(MEASUREMENTS)}
      >
        Download all 920 runs (CSV) ↓
      </a>
      <section>
        <h2>Overall comparison</h2>
        <Table
          headers={[
            "Algorithm",
            "Completed",
            "Optimal hits",
            "Quality (%)",
            "OPT / ALG",
            "Time (ms)",
            "Heap (KiB)",
          ]}
          body={ids.map((id, i) => {
            const s = rows.filter((r) => r.id === id),
              q = s.filter((r) => r.ok && r.opt);
            return [
              id + " · " + labels[i],
              cell(s, 5),
              q.filter((r) => r.size === r.opt).length + " / " + q.length,
              ...[0, 1, 2, 3].map((k) => cell(s, k)),
            ];
          })}
        />
        <p className="caption">
          Quality and approximation ratios are separate averages of per-input
          values on the same 109 inputs. Time and peak heap are medians over
          each algorithm’s completed runs. An optimal hit means the solution
          size equals F’s answer.
        </p>
        <h3>Speed and solution quality</h3>
        <p>
          Minimum degree (A) had the lowest median runtime. Excluding the
          deliberately adversarial five-arm inputs, it achieved 99.66% of the
          optimum on average. On every five-arm input it reached only 60%. The
          neighborhood PTAS (E) solved all those inputs optimally and had the
          highest mean quality among the approximation algorithms, 97.07%.
        </p>
        <p>
          Local search (D) improved A on just 4 of 115 inputs, gaining one disk
          each time. On the five-arm trap, replacing the hub alone cannot free
          two inner disks. The selected disk farther along each arm also blocks
          its inner disk. This explains why the one-for-two search can stop
          early.
        </p>
        <h3>Where adaptive strips help</h3>
        <p>
          G selected more disks than C on 88 inputs and tied on the other 27. On
          staggered rows, quality rose from 51.8% to 100%. On horizontal bands,
          G also reached 100%, but rotating the same bands reduced its mean
          quality to 73.4%. G can change strip heights and positions while the
          orientation stays horizontal.
        </p>
        <p>
          At 492 points, G took 14.53 ms at the median, compared with 11.49 ms
          for C. The extra work of testing bands was more expensive at this
          size.
        </p>
        <h3>Grid methods and timeouts</h3>
        <p>
          The shifting PTAS (B2) averaged 90.11% of the optimum, compared with
          46.02% for the fixed grid (B1). B2 also had the highest median heap
          usage. It solves many local problems and stores results for repeated
          cells.
        </p>
        <p>
          All 11 timeouts occurred on mixed-density inputs. F timed out six
          times and B2 five times. The dense center can leave a difficult exact
          subproblem even after the grid removes boundary disks. The quality
          figures therefore omit the hardest mixed-density cases.
        </p>
      </section>
      <Matrix names={names} bySize={false} />
      <Matrix names={names} bySize />
      <section>
        <h2>Experimental setup</h2>
        <p>
          We used spacing 1 and seeds 17, 42 and 83. Rings and staggered rows
          are deterministic, so we generated each once per size. The sizes are
          multiples of 41 to keep every five-arm group complete. Each input has
          equal weight in the overall averages.
        </p>
        <p>
          Both B2 and E used ε = 0.5. B2 tested 144 shifts of a grid with side
          length 12. We ran each method once per input in a separate process in
          reproducibly shuffled order, with a 1.5-second process timeout. We
          checked every returned set for duplicate vertices and pairwise
          conflicts.
        </p>
        <p>
          Native C++20, GCC 14.2 with -O3, Linux, AMD EPYC 9V74. Timings exclude
          input parsing, validation and replay. Short timings are sensitive to
          system noise. The playground uses WebAssembly with tracing and a
          different timeout.
        </p>
        <p>
          We measured peak live bytes requested through ordinary C++ new and
          new[] in a separate pass, including the input copy and adjacency
          lists. This excludes stack space, allocator overhead and the original
          input buffer. Each rerun returned the same size as its timed run.
        </p>
      </section>
    </div>
  );
}
