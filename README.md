# Maximum Independent Set in Unit Disk Graphs

Given a collection of disks of radius 1, how many can we keep without letting any two touch or overlap? Each disk is a vertex, and two vertices share an edge if their centers are at most 2 units apart. The goal is to find the largest set of vertices with no edges between them.

This project compares eight C++ implementations. The interactive website lets you run two algorithms on the same input, replay their decisions, and explore benchmark results across nine point distributions.

## Run the website

If you already have `dist/index.html`, open it in a browser. The page works offline.

To build the site from a fresh clone, install Node.js 22 or later and run these commands from the repository root.

```bash
npm ci
npm run build
```

Open `dist/index.html`. In **Playground**, click to add a disk, drag to move it, or Shift-click to remove it. Both panels share the same input and zoom level.

## Algorithms

| ID | Algorithm | Main idea |
| --- | --- | --- |
| A | Minimum degree | Select the vertex with the fewest remaining neighbors. |
| B1 | Fixed grid | Solve each 2 × 2 cell exactly and keep the largest of four groups of cells. |
| B2 | Grid PTAS | Try different grid shifts, discard disks that meet grid lines, and solve the remaining cells exactly. |
| C | Periodic strips | Use dynamic programming within narrow horizontal strips and choose the best global shift. |
| D | Local search | Start from A and replace one selected disk with two whenever possible. |
| E | Neighborhood PTAS | Expand a graph neighborhood until an extra layer adds little to the local optimum. |
| F | Branch and reduce | Find an exact solution by branching on vertices and pruning unnecessary searches. |
| G | Adaptive strips | Choose strip positions and heights using weighted interval scheduling. |

A PTAS is a polynomial-time approximation scheme. For a fixed accuracy parameter ε, B2 guarantees at least 1 − ε of the optimum, while E guarantees at least 1 / (1 + ε).

We developed G to investigate how much C loses by spacing its strips uniformly. G can reproduce any placement used by C, but it can also adjust the gaps between strips to match the input.

## Results

We tested 115 inputs ranging from 41 to 492 disks. Of 920 runs, 909 finished within the 1.5-second limit. All 11 timeouts occurred on mixed-density inputs. We report solution quality only for the 109 inputs where F certified the optimum.

- **Minimum degree** had the lowest median runtime. It achieved 99.66% of the optimum on average when we excluded the five-arm inputs. On those inputs, it achieved only 60%.
- **Neighborhood PTAS** had the highest mean solution quality among the approximation algorithms at 97.07% of the optimum.
- **Adaptive strips** improved on periodic strips in 88 inputs and tied in the other 27. On staggered rows, average quality rose from 51.81% to 100%.

To see why minimum degree can fail, select **Five-arm trap** in the playground, set the point count to 41 and spacing to 1, and compare A with F. Greedy takes the center first, blocking all five inner disks. It finishes with 6 disks. The exact solver skips the center and keeps 10.

The **Experimental results** page lets you filter by distribution and input size. The repository also includes the [measurements](experiments/measurements.csv), [summary tables](experiments/tables.csv), [input files](experiments/inputs/), and [selected vertex IDs](experiments/solutions.jsonl).

## Run the C++ solver

Use a C++20 compiler and CMake 3.16 or later. From the repository root, build the solver and run the tests.

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
(cd build && ctest -C Release --output-on-failure)
```

Run G on an existing dataset, or generate a new input and solve it with B2.

```bash
./build/mis G < datasets/7-64-17.txt
./build/mis generate 3 100 42 1.0 > sample.txt
./build/mis B2 0.5 < sample.txt
```

With a Visual Studio build, use `./build/Release/mis.exe` in Git Bash.

Input files contain one pair of coordinates per line, with no header. The solver returns JSON with the solution size, zero-based input indices, runtime, and memory statistics.

The generator takes a distribution ID, point count, random seed, and spacing multiplier. Larger spacing spreads the points farther apart.

| ID | Distribution | ID | Distribution | ID | Distribution |
| --- | --- | --- | --- | --- | --- |
| 0 | Uniform | 3 | Horizontal bands | 6 | Mixed density |
| 1 | Gaussian-like clusters | 4 | Diagonal bands | 7 | Staggered rows |
| 2 | Jittered lattice | 5 | Rings | 8 | Five-arm trap |

## Reproduce the experiments

Run these commands in a fresh copy of the repository. **They overwrite the saved measurements and summary tables.** The original runs used Linux, GCC 14.2, Python 3, and ε = 0.5 for both approximation schemes.

```bash
g++ -std=c++20 -O3 -DNDEBUG cpp/main.cpp -o mis
g++ -std=c++20 -O3 -DNDEBUG experiments/memory.cpp -o memory
python3 experiments/run.py ./mis
python3 experiments/memory.py ./memory
python3 experiments/tables.py
```

Each timed run includes graph construction and solving. A separate pass measures peak live C++ heap allocations. Use `heapBytes` in `measurements.csv` for memory comparisons. The raw process memory figure in `runs.csv` also included memory from the launcher on the original test machine.

The tables report average solution quality (ALG / OPT) and average approximation ratio (OPT / ALG) separately. Each timing is a single observation per algorithm and input, so small timing differences may vary across runs.

## Edit the website

| File | Contents |
| --- | --- |
| [website/lessons.txt](website/lessons.txt) | Algorithm descriptions and analyses |
| [website/results.tsx](website/results.tsx) | Results tables and discussion |
| [website/app.tsx](website/app.tsx) | Playground and navigation |
| [website/style.css](website/style.css) | Page layout and styling |
| [cpp/mis.hpp](cpp/mis.hpp) | Graph construction, dataset generators, and algorithms |

After editing the text, frontend, or measurements, run `npm run build` and refresh the page. If you rerun the experiments, update the discussion in `website/results.tsx` to match the new measurements.

If you change the C++ algorithms, activate Emscripten and run `bash build-wasm.sh` before rebuilding the site. The repository includes the compiled WebAssembly engine, so you can edit the website without installing Emscripten.

## References

- Das, da Fonseca, and Jallu. [Efficient independent set approximation in unit disk graphs](https://doi.org/10.1016/j.dam.2018.05.049).
- Andrade, Resende, and Werneck. [Fast Local Search for the Maximum Independent Set Problem](https://mauricio.resende.info/doc/indepset-ls2010.pdf).
- Nieberg, Hurink, and Kern. *A Robust PTAS for Maximum Weight Independent Sets in Unit Disk Graphs* (2004).
- Kleinberg and Tardos. *Algorithm Design*, section on weighted interval scheduling.
