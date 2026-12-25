import {Results} from "./results";
import { Note } from "./notes";
import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
declare const WORKER: string;
type Pt = [number, number];
type Frame = [
  string,
  number[],
  number[],
  number[],
  number[],
  number,
  number,
  number,
];
type Result = { frames: Frame[]; a: number; b: number; c: number; ms: number };
const url = URL.createObjectURL(
  new Blob([WORKER], { type: "text/javascript" }),
);
const algs = {
  A: [
    "Minimum degree",
    "Select a vertex with the fewest remaining neighbors. Delete its closed neighborhood and update degrees.",
    "5×",
  ],
  B1: [
    "Fixed grid",
    "Solve each 2 × 2 cell and keep the largest of four labels.",
    "4×",
  ],
  B2: [
    "Grid PTAS",
    "Try all integer shifts and keep the best solution.",
    "1 − ε",
  ],
  C: [
    "Periodic strips",
    "Sweep one period of length 2 + √3. For each active strip of height √3, sort by x and find the longest compatible chain.",
    "2.155×",
  ],
  D: [
    "Local search",
    "Start from A. Replace one vertex by two nonadjacent private neighbors and refill until no such swap remains.",
    "3×",
  ],
  E: [
    "BFS neighborhoods",
    "Expand a graph ball until its exact optimum grows by at most a factor of 1 + ε. Keep the inner solution and discard the outer ball.",
    "1 + ε",
  ],
  F: [
    "Branch & reduce",
    "Reduce leaves and isolated vertices, split components, then branch on including or excluding a maximum-degree vertex. Clique covers bound the search.",
    "Exact",
  ],
  G: [
    "Adaptive strips",
    "Find the best compatible collection of variable-height bands by weighted interval scheduling. Backtrack to recover the selected disks.",
    "2.155×",
  ],
};
type ID = keyof typeof algs;
const ids = Object.keys(algs) as ID[];
const sets = [
  "Uniform",
  "Gaussian-like clusters",
  "Jittered lattice",
  "Horizontal bands",
  "Diagonal bands",
  "Rings",
  "Mixed density",
  "Staggered rows",
  "Five-arm trap",
];
function fit(points: Pt[]) {
  const xs = points.map((q) => q[0]),
    ys = points.map((q) => q[1]);
  if (!xs.length) return [480, 320, 30, 1];
  const x = Math.min(...xs),
    X = Math.max(...xs),
    y = Math.min(...ys),
    Y = Math.max(...ys);
  const s = Math.min(960 / (X - x + 4), 640 / (Y - y + 4));
  return [480 - (s * (x + X)) / 2, 320 + (s * (y + Y)) / 2, s, 1];
}
function SearchHistory({ frames, step }: { frames: Frame[]; step: number }) {
  const f = frames[step],
    total = frames[frames.length - 1],
    peak = Math.max(1, total[1].length);
  const X = (v: Frame) => 4 + (392 * (v[7] - 1)) / Math.max(1, total[7] - 1);
  const Y = (n: number) => 57 - (51 * n) / peak;
  const pts = (best: boolean) =>
    frames.map((v) => X(v) + "," + Y(best ? v[6] : v[1].length)).join(" ");
  return (
    <div className="history">
      <div className="counts">
        <span>
          Current <b>{f[1].length}</b>
        </span>
        <span>
          Best so far <b>{f[6]}</b>
        </span>
        <span>
          Depth <b>{f[5]}</b>
        </span>
        <span>
          Remaining <b>{f[4].length}</b>
        </span>
      </div>
      <svg
        viewBox="0 0 400 62"
        preserveAspectRatio="none"
        role="img"
        aria-label="Current selection and best size across search events"
      >
        <path d="M4 6H396 M4 32H396 M4 57H396" stroke="#dce4ec" fill="none" />
        <polyline
          points={pts(false)}
          stroke="#007669"
          strokeWidth="2"
          fill="none"
        />
        <polyline
          points={pts(true)}
          stroke="#395abe"
          strokeDasharray="5 3"
          strokeWidth="2"
          fill="none"
        />
        <rect
          x={X(f)}
          y="0"
          width={400 - X(f)}
          height="62"
          fill="#f6f8fb"
          opacity=".78"
        />
        <path d={"M" + X(f) + " 1V61"} stroke="#26394b" />
        <circle cx={X(f)} cy={Y(f[1].length)} r="3.5" fill="#007669" />
      </svg>
      <div className="tracekey">
        <span>
          Event {f[7].toLocaleString()} / {total[7].toLocaleString()}
        </span>
        <span>
          {frames.length < total[7] ? "Sampled replay" : "Full replay"}
        </span>
      </div>
    </div>
  );
}
function Panel({
  camera,
  zoomAt,
  id,
  setId,
  p,
  edit,
  params,
  edges,
  disks,
  epoch,
}: {
  camera: number[];
  zoomAt: (factor: number, x?: number, y?: number) => void;
  id: ID;
  setId: (id: ID) => void;
  p: Pt[];
  edit: (p: Pt[]) => void;
  params: number[];
  edges: boolean;
  disks: boolean;
  epoch: number;
}) {
  const [res, set] = state<Result>(),
    [step, go] = state(0),
    [play, toggle] = state(false),
    [msg, status] = state("Computing…");
  const canvas = useRef<HTMLCanvasElement>(null),
    drag = useRef(-1);
  const key = JSON.stringify(params);
  effect(() => {
    set(undefined);
    toggle(false);
    status("Computing…");
    if (!p.length) {
      status("Click to add a point");
      return;
    }
    let worker: Worker;
    const delay = setTimeout(() => {
      worker = new Worker(url);
      worker.onmessage = ({ data: { r, ms } }) => {
        clearTimeout(timer);
        worker.terminate();
        if (!r) {
          status("Validation failed");
          return;
        }
        const [a, b, c, ...frames] = r;
        set({ a, b, c, frames, ms });
        go(frames.length - 1);
        status("");
      };
      worker.onerror = () => status("Worker stopped");
      worker.postMessage({
        args: [id, p.map((q) => q.join(" ")).join(" "), ...params],
      });
    }, 90);
    const timer = setTimeout(() => {
      worker?.terminate();
      status("10 s limit · reduce sample size");
    }, 10000);
    return () => {
      clearTimeout(delay);
      clearTimeout(timer);
      worker?.terminate();
    };
  }, [id, p, key, epoch]);
  let last = (res?.frames.length || 1) - 1;
  effect(() => {
    if (play) {
      if (step >= last) {
        toggle(false);
        return;
      }
      const t = setTimeout(
        () => go(step + 1),
        id === "F" ? Math.max(85, Math.min(470, 30000 / last)) : 470,
      );
      return () => clearTimeout(t);
    }
  }, [step, play, last]);
  const frame = res?.frames[step];
  const search = id === "F" && !!frame?.[7],
    remaining = new Set(frame?.[4] || []);
  const [note, chosen, focus, bands] =
    frame ?? (["", [], [], [], [], 0, 0, 0] as Frame);
  effect(() => {
    const el = canvas.current!;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(
        Math.exp(
          -Math.max(-200, Math.min(200, e.deltaY * (e.deltaMode ? 16 : 1))) *
            0.002,
        ),
        ((e.clientX - r.left) * 960) / r.width,
        ((e.clientY - r.top) * 640) / r.height,
      );
    }
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoomAt]);
  effect(() => {
    let c = canvas.current!,
      g = c.getContext("2d")!;
    let [ox, oy, s] = camera;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 960, 640);
    g.setTransform(s, 0, 0, -s, ox, oy);
    g.lineWidth = 1.8 / s;
    g.fillStyle = "#16867517";
    g.strokeStyle = "#36988788";
    // C stores occupied strips only. Extend its phase across the viewport.
    let visible = id.startsWith("B") ? [] : bands;
    if (id === "C" && bands.length) {
      const period = 2 + Math.sqrt(3);
      const first = Math.floor(((oy - 640) / s - bands[0]) / period);
      const last = Math.floor((oy / s - bands[0]) / period);
      visible = [];
      if (last - first < 2000) {
        for (let j = first; j <= last; ++j) {
          const bottom = bands[0] + j * period;
          visible.push(bottom, bottom + Math.sqrt(3));
        }
      }
    }
    for (let i = 0; i < visible.length; i += 2) {
      let h = visible[i + 1] - visible[i];
      g.fillRect(-ox / s, visible[i], 960 / s, h);
      g.strokeRect(-ox / s, visible[i], 960 / s, h);
    }
    if (res && id === "B1" && res.c === 2 && 2 * s > 3) {
      const a = bands[0] ?? res.a,
        b = bands[1] ?? res.b;
      g.fillStyle = "#0076691c";
      g.strokeStyle = "#60728366";
      for (let i = Math.floor(-ox / (2 * s)); i < (960 - ox) / (2 * s); i++)
        for (let j = Math.floor((oy - 640) / (2 * s)); j < oy / (2 * s); j++) {
          if ((i & 1) === a && (j & 1) === b) g.fillRect(2 * i, 2 * j, 2, 2);
          g.strokeRect(2 * i, 2 * j, 2, 2);
        }
    }
    if (res && id === "B2" && res.c * s > 3) {
      const d = res.c,
        x0 = bands[0] ?? res.a,
        y0 = bands[1] ?? res.b;
      g.fillStyle = "#d6752514";
      g.strokeStyle = "#b05c2acc";
      for (
        let x = x0 + d * Math.floor((-ox / s - x0) / d);
        x <= (960 - ox) / s + 1;
        x += d
      ) {
        g.fillRect(x - 1, (oy - 640) / s, 2, 640 / s);
        g.beginPath();
        g.moveTo(x, (oy - 640) / s);
        g.lineTo(x, oy / s);
        g.stroke();
      }
      for (
        let y = y0 + d * Math.floor(((oy - 640) / s - y0) / d);
        y <= oy / s + 1;
        y += d
      ) {
        g.fillRect(-ox / s, y - 1, 960 / s, 2);
        g.beginPath();
        g.moveTo(-ox / s, y);
        g.lineTo((960 - ox) / s, y);
        g.stroke();
      }
    }
    if (edges) {
      g.strokeStyle = "#8d9d9e88";
      p.forEach(([x, y], i) => {
        for (let j = 0; j < i; j++)
          if (
            (!search || (remaining.has(i) && remaining.has(j))) &&
            Math.hypot(p[j][0] - x, p[j][1] - y) <= 2
          ) {
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(...p[j]);
            g.stroke();
          }
      });
    }
    for (let active of [false, true])
      p.forEach(([x, y], i) => {
        if (chosen.includes(i) != active) return;
        if (search && !active && !remaining.has(i) && !focus.includes(i)) {
          g.beginPath();
          g.arc(x, y, 3.7 / s, 0, 2 * Math.PI);
          g.fillStyle = "#cfd6dc";
          g.fill();
          return;
        }
        let color = active
          ? "#007669"
          : focus.includes(i)
            ? "#db652b"
            : search
              ? "#41566b"
              : "#758991";
        g.beginPath();
        g.arc(x, y, 1, 0, Math.PI * 2);
        g.fillStyle = color + (active ? "29" : "0c");
        g.strokeStyle = color + (active ? "ee" : "70");
        g.lineWidth = (active ? 3 : 1.6) / s;
        if (disks) {
          g.fill();
          g.stroke();
        }
        g.beginPath();
        g.arc(x, y, (active ? 6 : 4) / s, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
      });
    if (search)
      for (const v of focus) {
        const [x, y] = p[v];
        g.lineWidth = 4 / s;
        g.strokeStyle = "#da5e1b";
        g.beginPath();
        g.arc(x, y, Math.max(11 / s, 1.05), 0, Math.PI * 2);
        g.stroke();
      }
  });
  function coord(e: React.PointerEvent): Pt {
    let r = e.currentTarget.getBoundingClientRect(),
      [x, y, s] = camera;
    return [
      (((e.clientX - r.left) * 960) / r.width - x) / s,
      (y - ((e.clientY - r.top) * 640) / r.height) / s,
    ];
  }
  const legend: Record<string, string> = {
    "Best shift so far": "Disks touching grid lines",
    "Solve one more cell": "Disks touching grid lines",
    "Minimum degree": "Neighbors removed",
    "Swap one for two and refill": "Replaced vertex",
    "Leaf or isolated vertex": "Remaining subproblem",
    "Branch on maximum degree": "Branch vertex",
    "Expand BFS ball": "Outer neighborhood",
    "Keep inner optimum": "Discarded vertices",
  };
  const highlighted = focus.filter((i) => !chosen.includes(i)).length;
  return (
    <article>
      <header>
        <select
          aria-label="Algorithm"
          value={id}
          onChange={(e) => setId(e.target.value as ID)}
        >
          {ids.map((k) => (
            <option key={k} value={k}>
              {k}　{algs[k][0]}
            </option>
          ))}
        </select>
        <strong>
          {res ? chosen.length : "–"} <small>/ {p.length}</small>
        </strong>
      </header>
      <canvas
        width="960"
        height="640"
        ref={canvas}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          let [x, y] = coord(e),
            i = p.findIndex(
              (q) => Math.hypot(q[0] - x, q[1] - y) * camera[2] < 17,
            );
          if (e.button == 2 || e.shiftKey) {
            edit(p.filter((_, j) => i != j));
            return;
          }
          if (i < 0) {
            if (p.length < 500) edit([...p, [x, y]]);
            return;
          }
          drag.current = i;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current >= 0)
            edit(p.map((q, i) => (i == drag.current ? coord(e) : q)));
        }}
        onLostPointerCapture={() => {
          drag.current = -1;
          edit([...p]);
        }}
      />
      <footer>
        <span>
          {msg || note}
          {search && focus.length > 0 && (
            <b className="pivot"> #{focus[0] + 1}</b>
          )}
          {!search && highlighted > 0 && (
            <span className="step-key">
              <i className="orange" /> {legend[note] || "Current vertices"} (
              {highlighted})
            </span>
          )}
        </span>
        <small>{res && res.ms.toFixed(2) + " ms"}</small>
      </footer>
      {search && res && <SearchHistory frames={res.frames} step={step} />}
      <footer>
        <button
          disabled={!res}
          onClick={() => {
            if (step === last) go(0);
            toggle(!play);
          }}
        >
          {play ? "Ⅱ Pause" : "▶ Replay"}
        </button>
        <input
          aria-label="Step"
          type="range"
          min="0"
          max={last}
          value={Math.min(step, last)}
          onChange={(e) => {
            toggle(false);
            go(+e.target.value);
          }}
        />
        <button disabled={!step || !res} onClick={() => go(step - 1)}>
          ←
        </button>
        <button disabled={step >= last} onClick={() => go(step + 1)}>
          →
        </button>
      </footer>
      {res && id.startsWith("B") && (
        <footer>
          {id === "B1"
            ? "2 × 2 cells · Shaded label"
            : "Cell side " + res.c + " · Shift"}{" "}
          ({bands[0] ?? res.a}, {bands[1] ?? res.b})
        </footer>
      )}
    </article>
  );
}
function App() {
  const [camera, setCamera] = state(fit([]));
  function zoomAt(factor: number, x = 480, y = 320) {
    setCamera(([ox, oy, s, z]) => {
      const next = Math.max(0.25, Math.min(16, z * factor)),
        k = next / z;
      return [x + (ox - x) * k, y + (oy - y) * k, s * k, next];
    });
  }
  let [p, edit] = state<Pt[]>([]),
    [k, kind] = state(7),
    [n, size] = state(64),
    [seed, reseed] = state(17),
    [scale, zoom] = state(1),
    [edges, edge] = state(true),
    [disks, disk] = state(true),
    [left, l] = state<ID>("C"),
    [right, r] = state<ID>("G"),
    [eps, E] = state(0.5),
    [gridEps, setGridEps] = state(0.5),
    [epoch, run] = state(0);
  effect(() => {
    const w = new Worker(url);
    w.onmessage = (e) => {
      edit(e.data.r);
      setCamera(fit(e.data.r));
    };
    w.postMessage({ gen: [k, n, seed, scale] });
    return () => w.terminate();
  }, [k, n, seed, scale]);
  const side = Math.ceil(6 / gridEps);
  let props = {
    camera,
    zoomAt,
    p,
    edit,

    edges,
    disks,
    epoch,
  };
  function field(
    name: string,
    v: number,
    f: (n: number) => void,
    min: number,
    max: number,
    step = 1,
  ) {
    return (
      <label>
        {name}
        <input
          type="number"
          value={v}
          min={min}
          max={max}
          step={step}
          onChange={(e) =>
            f(
              Math.max(
                min,
                Math.min(
                  max,
                  step === 1 ? Math.round(+e.target.value) : +e.target.value,
                ),
              ),
            )
          }
        />
      </label>
    );
  }
  const [route, routeTo] = state(location.hash.slice(1) || "algorithms");
  effect(() => {
    function change() {
      routeTo(location.hash.slice(1) || "algorithms");
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const lab = route === "playground" || route === "trap",
    methods = !lab && route !== "results";
  function trap() {
    kind(8);
    size(41);
    zoom(1);
    reseed(17);
  }
  effect(() => {
    if (route === "trap") trap();
    requestAnimationFrame(() => {
      if (ids.includes(route as ID))
        document.getElementById(route)?.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }, [route]);
  return (
    <>
      <aside>
        <a className={methods ? "active" : ""} href="#algorithms">
          Algorithms {methods ? "−" : "+"}
        </a>
        {methods && (
          <div>
            {ids.map((i) => (
              <a key={i} className={route === i ? "active" : ""} href={"#" + i}>
                <b>{i}</b>
                {algs[i][0]}
              </a>
            ))}
          </div>
        )}
        <a className={lab ? "active" : ""} href="#playground">
          Playground
        </a>
        <a className={route === "results" ? "active" : ""} href="#results">
          Experimental results
        </a>
      </aside>
      <main>
        {route==="results" && <Results names={sets}/>}
        {methods && (
          <>
            <h1>Solving Maximum Independent Set in Unit Disk Graphs</h1>
            <p>
              Each point is the center of a disk of radius 1. We want to keep as
              many disks as possible without letting any two touch or overlap.
              Two centers at distance 2 or less are neighbors in the graph. An
              independent set contains no pair of neighbors.
            </p>
            <p>
              Write O for a largest independent set and OPT for its size. For
              any group of vertices S, α(S) is the largest number we can keep
              from S. We use n for the number of vertices and m for the number
              of edges.
            </p>
            {ids.map((id) => (
              <Note
                key={id}
                id={id}
                title={algs[id][0]}
                description={algs[id][1]}
              />
            ))}
          </>
        )}
        {lab && (
          <>
            <h1>Playground</h1>
            <section id="lab">
              <div className="controls">
                <label>
                  Distribution
                  <select value={k} onChange={(e) => kind(+e.target.value)}>
                    {sets.map((s, i) => (
                      <option value={i} key={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                {field("Points", n, size, 1, 500)}
                {field("Seed", seed, reseed, 0, 999999)}
                {field("Spacing", scale, zoom, 0.2, 5, 0.1)}
                <button className="primary" onClick={() => reseed(seed + 1)}>
                  New sample ↗
                </button>
                <button onClick={() => run(epoch + 1)}>Run both</button>
              </div>
              <div className="line">
                <span>
                  <i /> Selected　 <i className="grey" /> Other
                </span>
                <label>
                  <input
                    type="checkbox"
                    checked={edges}
                    onChange={() => edge(!edges)}
                  />{" "}
                  Edges
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={disks}
                    onChange={() => disk(!disks)}
                  />{" "}
                  Disks
                </label>
                {[left, right].includes("E") &&
                  field("E ε", eps, E, 0.05, 2, 0.05)}
                {[left, right].includes("B2") && (
                  <>
                    <label>
                      B2 ε{" "}
                      <select
                        value={gridEps}
                        onChange={(e) => {
                          setGridEps(+e.target.value);
                        }}
                      >
                        {[0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.75, 0.9].map(
                          (v) => (
                            <option key={v}>{v}</option>
                          ),
                        )}
                      </select>
                    </label>
                    <span>
                      ℓ = {side}{" "}
                      {[left, right].includes("B2") &&
                        " · " +
                          side * side +
                          " shifts · at least " +
                          Math.round((1 - gridEps) * 100) +
                          "% of OPT"}
                    </span>
                  </>
                )}
              </div>
              {[left, right].includes("B2") && (
                <small>
                  In B2, shaded bands mark centers within one unit of a grid
                  line. Those disks are removed. Smaller ε gives B2 a stronger
                  guarantee and can take longer.
                </small>
              )}
              <div className="magnify">
                <button aria-label="Zoom out" onClick={() => zoomAt(0.8)}>
                  −
                </button>
                <output>{Math.round(100 * camera[3])}%</output>
                <button aria-label="Zoom in" onClick={() => zoomAt(1.25)}>
                  +
                </button>
                <button onClick={() => setCamera(fit(p))}>Fit both</button>
                <small>Scroll over either graph to zoom at the pointer.</small>
              </div>
              <div className="columns">
                <Panel
                  {...props}
                  id={left}
                  params={[
                    left === "B2" ? gridEps : left === "E" ? eps : 0.5,
                    0,
                    0,
                  ]}
                  setId={l}
                />
                <Panel
                  {...props}
                  id={right}
                  params={[
                    right === "B2" ? gridEps : right === "E" ? eps : 0.5,
                    0,
                    0,
                  ]}
                  setId={r}
                />
              </div>
              <div className="line">
                <span>
                  Click to add · Drag a center to move · Shift-click to remove
                </span>
                <a
                  download="points.txt"
                  href={
                    "data:text/plain;charset=utf-8," +
                    encodeURIComponent(p.map((q) => q.join(" ")).join("\n"))
                  }
                >
                  Save points ↓
                </a>
              </div>
              <small>
                Both views share one dataset. Times include browser tracing and
                serialization. Replay shows selected milestones, including the
                complete current selection for F. In F, dark points remain
                available, pale points are out, and the orange ring marks the
                branch vertex. The dashed blue line tracks the best size reached
                so far.
              </small>
            </section>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
