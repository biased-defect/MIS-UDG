# Solving Maximum Independent Set in Unit Disk Graphs

Extract the ZIP and open **dist/index.html** in a modern browser. The page bundles React, the C++20 WebAssembly engine and all styles. No server or network is needed. The same file can be hosted on a static site.

Click Playground in the left sidebar. Choose two algorithms above the canvases. Edit the shared point set with a click, drag, or Shift-click. Changing generator controls resets edits. Use Replay or the slider to inspect milestones. F follows the full branch path and uniformly thins long searches to at most 384 milestones plus the final result. The best count includes intermediate events skipped by sampling. The depth includes recursive component calls. Each panel uses a separate worker with a 10-second cutoff. Browser times include tracing and serialization. Use native runs for measurements. No experimental charts are included.

## Native build and test

Use CMake 3.16+ and a C++20 compiler with a recent standard library.

    cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
    cmake --build build --config Release
    ctest --test-dir build -C Release --output-on-failure
    ./build/mis G < datasets/7-64-17.txt
    ./build/mis B1 < datasets/0-64-17.txt
    ./build/mis generate 3 100 42 1.0 > sample.txt

On Windows with Visual Studio, use build\Release\mis.exe in cmd.exe for redirected input. Run CTest from the build directory if your CMake version lacks --test-dir.

Input is one finite x y pair per line (no header). Unit disks conflict at squared distance <= 4. Computations use double precision, so avoid near-tangent inputs for exact geometric comparisons. Output IDs are zero-based input row numbers. Arguments are algorithm ID and optional positive epsilon (default 0.5). B1 uses a fixed grid anchored at the origin with no tuning parameters. B2 requires 0 < epsilon < 1 and tests all integer shifts of a grid of side ceil(6/epsilon), capped at 1,000,000 in the CLI. The browser default 0.5 uses 144 shifts. The guaranteed fraction for B2 is 1 minus epsilon. E has its own epsilon control and guarantees 1/(1+epsilon).

## Native experiments

    python bench.py ./build/mis --sizes 32 64 128 --seeds 17 42 --timeout 5 --eps 0.5

Python 3.9+ standard library only. On Windows pass build/Release/mis.exe. Each run replaces raw.jsonl and regenerates corresponding datasets. The process timeout is in seconds. Native elapsed milliseconds include graph construction and solving, excluding parsing and validation. Peak resident memory in KiB measures the whole process on Linux/macOS, with -1 for unavailable Windows data. If F times out, the ratio is null. No extrapolated optima. The exact search and E can take exponential time in practice. B2 and G also become expensive on dense inputs.

Included datasets use kind-size-seed.txt and spacing 1. The generator arguments are kind, size, seed, spacing multiplier. Increasing spacing reduces density. Kinds 0–7 are uniform, four roughly Gaussian clusters, perturbed triangular lattice, horizontal bands, rotated bands, concentric rings, mixed density and staggered rows. The last case is designed to compare C and G. The test executable compares F with exhaustive enumeration and checks feasibility and bounds on small examples.

## Source map

- cpp/mis.hpp contains the generator, graph and all algorithms. A uses minimum residual degree. B1 solves each 2 × 2 cell by enumerating independent subsets of size at most four, then returns the largest of four parity classes. B2 deletes disks touching grid lines and maximizes over all integer shifts. Identical cell inputs reuse their exact solution. C scans periodic phase intervals with active height √3 and gap 2. D starts from A and makes private-neighbor swaps. E computes exact BFS ball solutions via F. F uses leaf reductions, connected components, branching and clique bounds. G performs weighted interval scheduling over all observed vertical ranges up to √3 high, with exact chain DP within each range. G is a proposed extension, with no claim of publication priority.
- cpp/main.cpp, cpp/web.cpp and cpp/test.cpp provide the CLI, WebAssembly bindings and tests.
- website/app.tsx, style.css and worker.js implement the playground. engine.js is generated from C++ and checked in for convenience.
- build.mjs creates the single offline HTML file.

## Rebuild the website

Use Node.js 22+ and npm. To change the C++ engine first activate Emscripten (tested with 4.0.10) and run the shell script from the project root in Bash.

    bash build-wasm.sh
    npm ci
    npm test
    npm run build

Skip the first command for frontend-only edits. npm test checks TypeScript. CTest checks the native algorithms.

## Reading

- Das, da Fonseca and Jallu, Efficient independent set approximation in unit disk graphs. https://doi.org/10.1016/j.dam.2018.05.049
- Andrade, Resende and Werneck, Fast Local Search for the Maximum Independent Set Problem. https://mauricio.resende.info/doc/indepset-ls2010.pdf
- Nieberg, Hurink and Kern, A Robust PTAS for Maximum Weight Independent Sets in Unit Disk Graphs (2004).
- Kleinberg and Tardos, Algorithm Design, weighted interval scheduling.

## Five-arm trap (generator 8)

Open Algorithms → Minimum degree → Try the five-arm trap. Use spacing 1 and a multiple of 41 points. Each independent block has five arms. Jitter is bounded to preserve adjacencies. The unique minimum-degree vertex within a block is the center (degree 5). Selecting it deletes all five inner points, leaving five disjoint cliques. Greedy scores 6. The five inner points and one outer point per arm give 10. No arm can yield more than two points since its seven non-inner points form a clique. This example is independent of tie-breaking. Incomplete blocks and other spacings may produce different ratios.

The website uses KaTeX with embedded fonts. Code panels extract functions from cpp/mis.hpp during the frontend build. Experimental results includes filterable tables and a CSV download.

Both panels share a fixed view during edits. Use the mouse wheel over a point to zoom around it, the + and − buttons for centered zoom, or Fit both to frame the current points.

The Algorithms page reads website/lessons.txt at build time. Lines starting with @ identify the algorithm and the C++ methods to display. Use # for a subsection, = for a displayed KaTeX equation and dollar signs for inline math. Rebuild with npm run build after editing.

Distribution changes keep both selected algorithms. The five-arm example link loads 41 points at spacing 1. Select A and F manually for the greedy versus optimum comparison. During replay the orange marker is explained under each graph only when relevant to the current step.

## Published experiment

Open dist/index.html and choose Experimental results. The site includes the measured data and works offline. experiments/inputs contains the 115 particular instances, named kind-size-seed.txt. The separate datasets folder contains additional playground samples. The original lessons.txt supplied for this version is preserved in website.

- measurements.csv contains all attempts, with blank fields where a measurement is unavailable. quality is ALG/OPT and ratio is OPT/ALG. Both are fractions.
- tables.csv contains aggregate, per-size, per-distribution and detailed size-by-distribution summaries. All completed solutions contribute to runtime and memory. Quality comparisons require a certified optimum.
- solutions.jsonl contains zero-based point indices for the 909 completed runs.
- runs.csv is the timing log. Its raw peakKiB field includes parent process memory on this host and is excluded from the report. Use heapBytes in measurements.csv for the separate C++ allocation measurement.

To rerun from the root in a fresh copy (Linux, GCC 14.2, Python 3), use the following commands. They overwrite the archived results. Hardware and system load affect timings and timeouts.

    g++ -std=c++20 -O3 -DNDEBUG cpp/main.cpp -o mis
    g++ -std=c++20 -O3 -DNDEBUG experiments/memory.cpp -o memory
    python3 experiments/run.py ./mis
    python3 experiments/memory.py ./memory
    python3 experiments/tables.py
    npm ci
    npm run build

The website embeds measurements.csv at build time. Narrative findings refer to the original measurements, so review those statements before publishing a different run. The time limit in run.py is 1.5 s per fresh process. The separate heap pass uses a 15 s safety limit. Timeouts do not receive an approximation ratio or a memory estimate. Runtime is a single observation per method and instance, useful for broad comparisons rather than close rankings.
