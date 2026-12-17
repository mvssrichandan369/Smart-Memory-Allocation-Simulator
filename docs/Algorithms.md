# Algorithms and Memory Operations

All algorithms receive the block list in address order and return the **index** of the chosen free block, or `-1`.

## First Fit — `backend/src/FirstFit.cpp`
Scan from address 0; return the first free block with `size >= request`.
Fast; tends to leave small holes near the start of memory. Complexity O(n).

## Best Fit — `backend/src/BestFit.cpp`
Scan all blocks; return the **smallest** free block with `size >= request` (ties → lower address).
Leaves the smallest leftover; can create many tiny unusable holes. O(n).

## Next Fit — `backend/src/NextFit.cpp`
Start at the block containing `nextFitPointer` (end of the previous allocation), scan forward and **wrap around** to the start. Spreads allocations across memory. O(n).

## Worst Fit — `backend/src/WorstFit.cpp`
Return the **largest** free block that fits (ties → lower address). Leaves the largest leftover hole, but quickly consumes big blocks. O(n).

## Memory operations — `backend/src/MemoryOperations.cpp`
| Operation | What it does |
|---|---|
| **MEMCHK** | Calls the selected algorithm to find a suitable block. |
| **MEMSPLIT** | If the chosen block is larger than the request, splits it into an exact part + free remainder. |
| **MEMALLOC** | Marks the block as owned by the process. |
| **MEMFREE** | Marks the process's block as free. |
| **MEMMERGE** | Combines adjacent free blocks into one. |

Allocation = MEMCHK → (MEMSPLIT) → MEMALLOC. Deallocation = MEMFREE → MEMMERGE.

## Metrics — `backend/src/Statistics.cpp`
- Memory Utilization = Allocated / Total × 100
- Allocation Success Rate = Successful / Total Requests × 100
- External Fragmentation = (Total Free − Largest Free Block) / Total Free × 100

Each returns 0 when its denominator is 0. **External** fragmentation is free memory split into separate holes. **Internal** fragmentation (unused space inside an allocated block) does not occur here because blocks are split to the exact requested size.
