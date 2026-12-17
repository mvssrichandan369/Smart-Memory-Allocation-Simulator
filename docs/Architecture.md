# Architecture

```text
┌──────────────────────── frontend (React + TypeScript + Vite) ───────────────────────┐
│ pages/*.tsx  →  components/*.tsx                                                     │
│        │ useMemory()  (hooks/useMemory.ts — shared state, toasts)                    │
│        ▼                                                                             │
│ services/memoryApi.ts  — the ONLY file that talks to the backend (fetch + JSON)      │
└───────────────────────────────┬──────────────────────────────────────────────────────┘
                                │ HTTP/JSON  (default http://localhost:8081/api)
┌───────────────────────────────▼──────────── backend (C++17) ─────────────────────────┐
│ src/main.cpp            REST endpoints, JSON conversion (cpp-httplib, nlohmann/json)  │
│ src/MemoryManager.cpp   simulator state: blocks, processes, history, samples          │
│   ├─ src/MemoryOperations.cpp   MEMCHK·SPLIT·ALLOC·FREE·MERGE·COMPACT  │
│   ├─ src/FirstFit.cpp  src/BestFit.cpp  src/NextFit.cpp  src/WorstFit.cpp             │
│   └─ src/Statistics.cpp         utilization, success rate, fragmentation              │
│ src/BuddyAllocator.cpp  separate buddy-system allocator (power-of-two blocks)         │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

## Data model
- Memory is a `std::vector<MemoryBlock>` kept in **address order**. Each block has `id`, `start`, `size`, `free`, `processId`.
- Neighbouring free blocks are always merged, so the list never contains two adjacent free blocks.
- Next Fit keeps a `nextFitPointer` = end address of the last allocation.

## REST API
| Method | Path | Body | Purpose |
|---|---|---|---|
| POST | `/api/memory/init` | `{ totalMemory, algorithm }` | New memory, clear history |
| GET | `/api/memory/state` | – | Current state |
| PUT | `/api/memory/algorithm` | `{ algorithm }` | Change algorithm |
| POST | `/api/processes` | `{ processId, name?, size }` | Create process (not allocated) |
| POST | `/api/processes/:id/allocate` | – | Allocate a waiting/failed process |
| DELETE | `/api/processes/:id` | – | Remove a non-allocated process |
| POST | `/api/memory/allocate` | `{ processId, name?, size }` | Create + allocate |
| POST | `/api/memory/deallocate` | `{ processId }` | Free + merge |
| POST | `/api/memory/reset` | – | Fresh memory, keep history |
| POST | `/api/memory/workload` | `{ totalMemory, algorithm, ops }` | Replay a request sequence |
| POST | `/api/memory/compact` | – | MEMCOMPACT |
| POST | `/api/memory/simulate` | `{ totalMemory, algorithm, ops }` | Run ops on a separate instance (live session untouched; used for replay slider) |
| POST | `/api/buddy/init` | `{ totalMemory, minBlock }` | New buddy memory |
| GET | `/api/buddy/state` | – | Buddy state |
| POST | `/api/buddy/allocate` | `{ processId, size }` | Buddy allocation |
| POST | `/api/buddy/free` | `{ processId }` | Free + buddy merge |
| GET | `/api/memory/statistics` | – | Metrics only |
| POST | `/api/memory/compare` | `{ totalMemory, ops }` | Run on all 4 algorithms |

Every state response includes a `statistics` object. Errors return **HTTP 400** with a plain-text message. The JSON shapes are mirrored in `frontend/src/types/memory.ts`.

Algorithm names in JSON: `first-fit`, `best-fit`, `next-fit`, `worst-fit`. All sizes are in KB.

## Sessions, undo/redo and refresh
Every change is recorded as an operation (`alloc`, `free`, `algorithm`, `compact`). A session is `{ totalMemory, startAlgorithm, ops }`.
Undo, redo, import and page refresh all send that list to `/api/memory/workload`, so the C++ engine recomputes memory
from scratch — no numbers are stored or invented by the frontend.
