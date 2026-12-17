# Test Cases

## Automated unit tests (`backend/tests`, run with `ctest`)
| File | What is checked |
|---|---|
| `test_first_fit.cpp` | First hole chosen; exact fit; no fit returns -1; contiguous placement from 0 |
| `test_best_fit.cpp` | Smallest suitable hole chosen; X lands at 600 (Best Fit) vs 100 (First Fit) |
| `test_next_fit.cpp` | Search continues after last allocation; wrap-around to address 0 |
| `test_worst_fit.cpp` | Largest hole chosen; ties go to lower address |
| `test_memory_operations.cpp` | Split/alloc/free/merge; formulas with zero denominators; 50% fragmentation scenario; invalid ID, size, duplicate ID, memory limits |
| `test_compaction.cpp` | MEMCOMPACT packing order and addresses; fragmentation drops to 0; MEMCHK trace length per algorithm; session replay (algorithm switches + compaction) reproduces memory exactly |
| `test_buddy.cpp` | Power-of-two rounding and splitting; minimum block; full re-merge; failure leaves memory unchanged; 400 random steps: blocks tile memory, are size-aligned, free buddies always merged |
| `test_random_invariants.cpp` | 1500 random allocate/free steps **per algorithm** (plus periodic compaction). Every placement is compared with a brute-force definition of the algorithm; after every step: no gaps/overlaps, no adjacent free blocks, blocks match processes, every statistic recomputed and compared, failures change nothing |
| `test_edge_cases.cpp` | Rejects zero/negative/oversize/overflow allocations, zero/negative/below-min/absurd init sizes, empty/illegal/too-long process IDs, duplicate active IDs, freeing nonexistent or already-released processes, allocating released processes, removing allocated processes, invalid algorithm names. Verifies exact fit, memory-full failure, fragmentation failure, compaction recovery, 20 rounds of alloc/dealloc churn, and the nine memory invariants after every operation. Buddy: non-power-of-two totals, zero/negative/oversize requests, duplicate IDs, double free, full buddy re-merge |

## Predefined scenarios (Simulator page → Test scenarios)
| # | Scenario | Memory | Requests | Expected behaviour |
|---|---|---|---|---|
| 1 | Basic allocation | 1000 KB, FF | P1 100, P2 200, P3 300 | All succeed; 400 KB free in one block |
| 2 | Exact-fit allocation | 600 KB, FF | A,B,C 200; free B; D 200 | D fills B's hole with no split; 100% utilization |
| 3 | Memory exhaustion | 500 KB, FF | P1 300, P2 150, P3 100 | P3 fails – only 50 KB free |
| 4 | External fragmentation | 1000 KB, FF | P1–P5 200; free P2, P4; P6 300 | P6 fails although 400 KB free; fragmentation 50% |
| 5 | Deallocation & merging | 800 KB, FF | A,B,C 200; free A, B, C | Holes merge back to one 800 KB block |
| 6 | Multiple processes | 2048 KB, FF | 8 processes, free P3, P6, then P9 60, P10 200 | All succeed; holes reused |
| 7 | Best Fit comparison | 1000 KB, BF | A100 B300 C200 D150 E250; free B, D; X 140 | Best Fit puts X at 600 (150 KB hole) |
| 8 | Next Fit pointer | 600 KB, NF | A,B,C 100; free A; D 50; E 50 | D placed at 300, not at 0 |

## Manual validation checks
- Duplicate active process ID → error message, nothing changes.
- Size 0, negative, or larger than total memory → error message.
- Deallocating a process that is not allocated → error message.
- Total memory outside 64 KB – 1 GB → error message.
- Stopping the C++ server → the frontend shows "C++ engine not reachable" with a Retry button.
