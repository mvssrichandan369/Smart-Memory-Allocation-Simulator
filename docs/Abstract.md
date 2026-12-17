# Abstract

**Smart Memory Allocation Simulator & Visualizer** is an interactive tool for studying contiguous (variable-partition) memory allocation, a core topic in Operating Systems.

The core engine is written in **C++17**. It models main memory as an ordered list of free and allocated blocks and implements four placement strategies — **First Fit, Best Fit, Next Fit and Worst Fit** — together with the five basic memory operations **MEMCHK, MEMALLOC, MEMSPLIT, MEMFREE and MEMMERGE**. The engine is exposed through a small REST API.

A **React + TypeScript** frontend sends requests to this API and displays the result: a proportional memory map, process tables, an operation timeline and charts for utilization, success rate and external fragmentation. The same request sequence can be replayed on all four algorithms so their behaviour can be compared on identical input.

The project turns static textbook diagrams into a measurable, reproducible experiment and shows that the "best" algorithm depends on the workload.
