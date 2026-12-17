# Results

The numbers below were produced by the C++ engine (`POST /api/memory/compare`) for each predefined scenario, running the same request sequence on all four algorithms.

| Scenario | First Fit | Best Fit | Next Fit | Worst Fit |
|---|---|---|---|---|
| Basic allocation | 3 ok · util 60.0% · frag 0% | same | same | same |
| Exact fit | 4 ok · util 100% | same | same | same |
| Memory exhaustion | 2 ok, 1 failed · util 90% | same | same | same |
| External fragmentation | 5 ok, 1 failed · frag 50.0% | same | same | same |
| Deallocation & merging | 1 block of 800 KB free | same | same | same |
| Multiple processes | util 78.8% · frag 5.5% · largest 410 KB | util 78.8% · frag 5.5% · largest 410 KB | util 78.8% · **frag 49.3%** · largest 220 KB | util 78.8% · **frag 49.3%** · largest 220 KB |
| Best Fit comparison | frag 48.4% · largest 160 KB | **frag 3.2% · largest 300 KB** | frag 48.4% · largest 160 KB | frag 48.4% · largest 160 KB |
| Next Fit pointer | frag 0% · largest 300 KB | frag 0% · largest 300 KB | frag 33.3% · largest 200 KB | frag 33.3% · largest 200 KB |

## Observations
- For simple workloads with no holes, all algorithms behave identically.
- When suitable holes of different sizes exist, **Best Fit** preserved the largest contiguous free block in these workloads, giving the lowest external fragmentation.
- **Next Fit** and **Worst Fit** spread allocations into large free regions, which split the big trailing block and raised fragmentation in these workloads.
- In every scenario success counts were equal; differences appear in *how* the remaining free memory is shaped, which affects future requests.
- These results are workload-specific. No algorithm is best in every case; for example, Best Fit tends to create many tiny holes in long-running workloads.

Screenshots of the running application are in `screenshots/`.
