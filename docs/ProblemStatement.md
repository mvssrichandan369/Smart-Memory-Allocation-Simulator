# Problem Statement

When processes are loaded into contiguous memory, the operating system must decide **which free block (hole)** to give each request. Over time, allocation and deallocation leave holes of different sizes scattered through memory. A request can then fail even though the *total* free memory is large enough — this is **external fragmentation**.

Students usually learn the four placement algorithms (First, Best, Next and Worst Fit) from static diagrams. It is difficult to:

- watch how holes are split and merged over a sequence of requests,
- see why a request fails (true shortage vs. fragmentation),
- measure utilization and fragmentation with real numbers,
- compare algorithms on exactly the same request sequence.

**Goal:** build a simulator whose C++ engine implements these algorithms and operations correctly, and a visual interface that makes every step and metric observable.
