# AlgoLab — Interactive Pathfinding & Sorting Studio

AlgoLab is a plain HTML, CSS, and JavaScript study prototype built with AI assistance for exploring pathfinding and sorting algorithms in the browser. It runs directly over `file://`, a local static server, or GitHub Pages with no build step or backend.

Live: https://mahmutgok.github.io/projects/algolab/

## Features

- **Dual Studio Modes:** Switch between the **Pathfinding Lab** and **Sorting Studio**.
- **Bilingual Mentor Notes (EN / TR):** Toggle explanations and technical terms between English and Turkish (paired terminology such as *priority queue / öncelik kuyruğu*, *heuristic / sezgisel*, *partitioning / bölümleme*, and *merging / birleştirme*).
- **Frame-Queue Playback:** Every run records a trace of visual frames driven by a `requestAnimationFrame` accumulator loop, so **Run**, **Pause / Resume**, **Step +1**, and live **Speed** changes stay predictable.
- **Responsive Layout:** Adapts from desktop monitors down to 390px mobile viewports without horizontal overflow.

## Mode 1: 2D Grid Pathfinding Lab

- **Algorithms:**
  - **A\* Search:** Min-Heap priority queue with admissible Manhattan heuristic (`h = |r₁ - r₂| + |c₁ - c₂|`), respects weighted terrain.
  - **Dijkstra:** Uniform-cost priority queue search, finds the lowest-cost route on weighted terrain.
  - **BFS (Breadth-First Search):** FIFO queue, minimizes step count on unweighted grids (ignores weight `5` so you can compare its real `Path Cost` against A\* and Dijkstra).
  - **DFS (Depth-First Search):** LIFO stack, explores deep branches first and does not guarantee the shortest path.
- **Interactive Grid Controls:**
  - Switch between **Wall** and **Weight (5)** brushes; click or drag to draw, re-click/drag to erase.
  - Drag the **Start (cyan)** or **Target (coral)** node to reposition.
  - Generate patterns: **Maze** (iterative recursive backtracking), **Random** obstacles, **Weights** (terrain clusters), **Clear Path**, and **Clear Walls**.
- **Live Telemetry:** Visited Nodes, Path Length, Path Cost, Frame counter, and a Big-O Time/Space Complexity card.

## Mode 2: Array Sorting Studio

- **Algorithms:**
  - **Quick Sort** (Lomuto partitioning with pivot highlight)
  - **Merge Sort** (top-down recursive divide and conquer)
  - **Insertion Sort** (adaptive sorted-prefix shifting)
  - **Selection Sort** (minimum-scan selection with one swap per pass)
  - **Bubble Sort** (adjacent swaps with early-exit optimization)
- **Controls:**
  - Array size slider (`12`–`80`)
  - Speed slider (`1%`–`100%`)
  - Input presets: **Random**, **Nearly Sorted**, and **Reversed**
  - **Reset** restores the same input snapshot so you can compare algorithms on identical data.
  - Optional **Web Audio API** pitch-tone toggle (sine/triangle oscillators mapped to bar value, guarded against browser autoplay blocks).
- **Live Telemetry:** Comparisons, Swaps / Writes, Array Length, Frame counter, plus Best/Average/Worst Time, Space, and Stability.

## Files

```text
projects/algolab/
├── index.html   # Studio markup, controls, and shared world-switcher links
├── style.css    # Dark styling, animations, and responsive rules
├── algolab.js   # Pathfinding/sorting engines, MinHeap, audio, and playback loop
└── README.md    # Documentation
```

## Running Locally

Open `index.html` directly in your browser, or serve the repository root with Python:

```bash
py -m http.server 8090
```

Then visit `http://127.0.0.1:8090/projects/algolab/`.

## Note

Part of Mahmut Gök's Computer Engineering study portfolio (AI-assisted prototype built as an interactive learning tool).
