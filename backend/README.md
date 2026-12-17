# Backend — C++17 Memory Allocation Engine

Implements First Fit, Best Fit, Next Fit and Worst Fit plus the MEMCHK / MEMALLOC / MEMSPLIT / MEMFREE / MEMMERGE operations, and serves them over a REST API.

## Folder contents
| Path | Purpose |
|---|---|
| `include/MemoryBlock.h` | Data types: `Algorithm`, `MemoryBlock`, `Process`, `HistoryEntry`, `AllocationResult`, `UsageSample`, `WorkloadOp` |
| `include/AllocationAlgorithms.h` | Declarations of the four algorithms + `selectBlock()` dispatcher |
| `include/MemoryManager.h` | `MemoryOps` namespace (5 operations) and the `MemoryManager` simulator class |
| `include/Statistics.h` | `MemoryStatistics` and the metric formulas |
| `src/FirstFit.cpp` `src/BestFit.cpp` `src/NextFit.cpp` `src/WorstFit.cpp` | One algorithm per file |
| `src/MemoryOperations.cpp` | MEMCHK, MEMSPLIT, MEMALLOC, MEMFREE, MEMMERGE |
| `src/MemoryManager.cpp` | Validation, allocation/deallocation flow, history, samples |
| `include/BuddyAllocator.h` / `src/BuddyAllocator.cpp` | Buddy-system allocator (separate from the four fit algorithms) |
| `src/Statistics.cpp` | Utilization, success/failure rate, external fragmentation |
| `src/main.cpp` | REST server (`memory_server`) and JSON conversion |
| `tests/*.cpp` | Unit tests (one per algorithm + memory operations), `TestHelpers.h` = tiny CHECK macro |
| `third_party/httplib.h`, `third_party/json.hpp` | Header-only libraries: cpp-httplib v0.18.3 (MIT) and nlohmann/json v3.11.3 (MIT) |
| `CMakeLists.txt` | Builds `memory_engine` library, `memory_server`, and the tests |

## Requirements
- C++17 compiler (g++ 9+, clang 10+, or MSVC 2019+)
- CMake 3.16+

## Build, test, run
```bash
cd backend
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
cd build && ctest --output-on-failure && cd ..
./build/memory_server          # listens on http://localhost:8081/api
./build/memory_server 9000     # or choose a port
```
On Windows (Visual Studio generator) the executables are in `build\Release\`, e.g. `build\Release\memory_server.exe`, and tests run with `ctest -C Release`.

## Quick API check
```bash
curl -X POST localhost:8081/api/memory/init -H "Content-Type: application/json" -d '{"totalMemory":1000,"algorithm":"best-fit"}'
curl -X POST localhost:8081/api/memory/allocate -H "Content-Type: application/json" -d '{"processId":"P1","size":200}'
curl localhost:8081/api/memory/statistics
```
The full endpoint list is in `../docs/Architecture.md`.

| Test | Purpose |
|---|---|
| `tests/test_compaction.cpp` | Compaction, MEMCHK trace, session replay |
| `tests/test_buddy.cpp` | Buddy split/merge, alignment, failures |
| `tests/test_random_invariants.cpp` | 1500-step randomized audit per algorithm against brute-force definitions |
