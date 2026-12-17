# Conclusion

The project delivers a working C++ memory allocation engine with four placement algorithms and five modular memory operations, verified by automated unit tests, and an interactive React interface connected to it over a REST API.

The simulator shows clearly that:
- a request can fail purely because of **external fragmentation**, even with enough total free memory;
- **merging** adjacent holes on deallocation is essential to keep memory usable;
- the choice of algorithm changes the *shape* of free memory, and therefore the success of future requests;
- no single algorithm is best for every workload.

## Future scope
- Memory compaction to remove external fragmentation.
- Paging and segmentation models.
- Buddy-system allocation.
- Random workload generation and statistical benchmarking over many runs.
- Persisting simulation sessions to files.
