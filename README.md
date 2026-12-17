# Smart Memory Allocation Simulator & Visualizer

**Understand, Simulate and Compare Memory Allocation Algorithms.**
B.Tech Operating Systems — Project #27: Memory Allocation.

A C++17 engine implements First Fit, Best Fit, Next Fit and Worst Fit with modular memory operations (MEMCHK, MEMALLOC, MEMSPLIT, MEMFREE, MEMMERGE, MEMCOMPACT), plus a buddy-system allocator. A React + TypeScript dashboard talks to it over a REST API and visualizes every step.

![Dashboard](screenshots/dashboard.png)

## Features
- Four allocation algorithms, each in its own C++ file, covered by unit tests
- Block splitting on allocation and merging of adjacent free blocks on deallocation
- Clear failure reasons: *insufficient memory* vs *external fragmentation*
- Proportional memory map with addresses, sizes, owners, tooltips and Next Fit pointer
- Process manager: add, allocate, deallocate, retry, remove, search and filter
- Eight predefined test scenarios with expected vs. actual results
- Algorithm comparison on identical workloads (charts + table)
- Performance analytics: utilization, success/failure rate, external fragmentation, largest free block, history over time
- Filterable allocation history timeline with a **replay slider** (see memory after any step, rewind the session there)
- **Step-by-step mode**: watch MEMCHK inspect each block, with the checked block highlighted on the map
- **Compaction**: one click packs allocated blocks to address 0 and turns all free memory into one block
- **Random workload benchmark**: seeded random requests run identically on all four algorithms many times; averages + CSV export
- **Buddy system** allocator (power-of-two splitting/merging, internal fragmentation)
- **Undo / redo** (Ctrl+Z / Ctrl+Shift+Z), **export / import session** as JSON, comparison table as CSV
- Session is **kept after a page refresh** (it is replayed into the C++ engine on load)
- **Presentation mode**: large full-screen walkthrough of the 8 scenarios, expected vs actual
- Accessible memory map: click/tap blocks for details, keyboard focus, striped pattern on allocated blocks
- Dark/light theme, responsive layout

## Technology stack
| Layer | Technology |
|---|---|
| Engine | C++17, CMake, cpp-httplib, nlohmann/json, CTest |
| Interface | React 19, TypeScript, Vite, Tailwind CSS 4, Recharts, Lucide icons, Radix UI, Sonner |

## Folder structure
```text
Smart-Memory-Allocation-Simulator/
├── backend/                  C++ engine — ALL allocation logic lives here
│   ├── include/              Header files (data types, algorithms, manager, statistics)
│   ├── src/                  One .cpp per algorithm + operations, manager, statistics, REST server
│   ├── tests/                Unit tests (run with ctest)
│   ├── third_party/          Header-only HTTP and JSON libraries
│   ├── CMakeLists.txt
│   └── README.md
├── frontend/                 React + TypeScript interface (no allocation logic)
│   ├── public/               Static files (favicon)
│   ├── src/
│   │   ├── assets/           Images used by the UI (currently none)
│   │   ├── components/       Reusable UI pieces (Sidebar, Navbar, MemoryVisualizer, charts, ...)
│   │   │   └── ui/           Base buttons, tooltip, dialog, toast
│   │   ├── pages/            One file per screen (Dashboard, Simulator, ...)
│   │   ├── services/         memoryApi.ts — the only code that calls the C++ API
│   │   ├── types/            memory.ts — shared TypeScript interfaces + scenario data
│   │   ├── hooks/            useMemory.ts — shared simulator state
│   │   ├── lib/  utils/      Class-name helper and display formatting
│   │   ├── App.tsx           Layout + page switching
│   │   ├── main.tsx          Entry point
│   │   └── index.css         Theme (design tokens)
│   ├── .env.example
│   ├── package.json  tsconfig.json  vite.config.ts  index.html
├── docs/                     Abstract, objectives, architecture, algorithms, flowcharts, tests, results, viva
├── screenshots/              Real screenshots of the running application
├── README.md
└── .gitignore
```

### Frontend files
| File | Purpose |
|---|---|
| `components/Sidebar.tsx` / `Navbar.tsx` | Navigation and top bar (memory config, status, theme, reset) |
| `components/StatCard.tsx` | Metric card |
| `components/MemoryBlock.tsx` / `MemoryVisualizer.tsx` | One block rectangle / the whole proportional memory map |
| `components/MemoryTable.tsx` / `MemoryStats.tsx` | Block table / six summary cards |
| `components/ProcessForm.tsx` / `AlgorithmSelector.tsx` / `AllocationResult.tsx` | Simulator inputs and result panel |
| `components/ComparisonChart.tsx` | All Recharts charts (utilization, free memory, fragmentation, distribution, comparison bars) |
| `components/AllocationHistory.tsx` | Operation timeline list |
| `components/Primitives.tsx` | Panel, Tag, table cells, page header |
| `components/StepThrough.tsx` | Step-by-step MEMCHK player |
| `components/SessionControls.tsx` | Export / import session buttons |
| `components/HistoryReplay.tsx` | Replay slider on the History page |
| `components/RandomBenchmark.tsx` | Random workload benchmark (Comparison page) |
| `utils/workload.ts` | Seeded random workload generator + session-file validation |
| `components/Link.tsx` / `nav.ts` | Tiny hash router and the sidebar items |
| `pages/Dashboard.tsx` | Overview |
| `pages/Simulator.tsx` | Configure memory, allocate/free, run scenarios, split/merge view |
| `pages/Algorithms.tsx` | The four algorithms explained, with live engine results |
| `pages/Learn.tsx` | Viva preparation: 12 topics with diagrams and an interactive demo |
| `pages/TestResults.tsx` | Every scenario executed live against the C++ engine and verified |
| `pages/ProcessManager.tsx` | Process table with actions, search, filter |
| `pages/MemoryVisualization.tsx` | Large memory map, block distribution, block table |
| `pages/Comparison.tsx` | Same workload on all four algorithms |
| `pages/Analytics.tsx` | Metrics, charts, formulas |
| `pages/History.tsx` | Filterable allocation history |
| `pages/Buddy.tsx` | Buddy-system allocator |
| `pages/Present.tsx` | Presentation mode |
| `pages/About.tsx` | Academic project information |

The backend file guide is in `backend/README.md`.

## Installation and execution

### 1. Requirements
- C++17 compiler + CMake 3.16+
  - Ubuntu/Debian: `sudo apt install build-essential cmake`
  - macOS: `xcode-select --install && brew install cmake`
  - Windows: Visual Studio 2022 (Desktop C++) + CMake
- Node.js 20+ and npm

### 2. Compile the C++ backend and run tests
```bash
cd Smart-Memory-Allocation-Simulator/backend
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
cd build
ctest --output-on-failure
cd ..
```

### 3. Start the backend (terminal 1)
```bash
./build/memory_server            # http://localhost:8081/api
```
(Windows: `build\Release\memory_server.exe`)

### 4. Start the frontend (terminal 2)
```bash
cd Smart-Memory-Allocation-Simulator/frontend
cp .env.example .env             # Windows: copy .env.example .env
npm install
npm run dev                      # open http://localhost:5173
```

### 5. Production build of the frontend (optional)
```bash
npm run build
npm run preview
```

If the frontend shows **"C++ engine not reachable"**, start `memory_server` and click *Retry connection*. If you run the server on a different port, edit `VITE_MEMORY_API_URL` in `frontend/.env` and restart `npm run dev`.

## Documentation
See `docs/` — Abstract, Problem Statement, Objectives, Architecture (with REST API table), Algorithms, Flowcharts, Test Cases, Results, Conclusion, Viva Questions.

## Third-party licenses
cpp-httplib (MIT, © yhirose) and nlohmann/json (MIT, © Niels Lohmann) are included in `backend/third_party`.
