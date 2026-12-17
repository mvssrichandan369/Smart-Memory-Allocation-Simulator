# Viva Questions

**1. What is contiguous memory allocation?**
Each process gets one continuous region of main memory.

**2. What is a hole?**
A free block of memory between (or around) allocated blocks.

**3. Explain First Fit.**
Allocate the first hole large enough, scanning from the lowest address.

**4. Explain Best Fit.**
Allocate the smallest hole that is large enough, minimizing the leftover.

**5. Explain Worst Fit.**
Allocate the largest hole, so the leftover is as large as possible.

**6. How is Next Fit different from First Fit?**
Next Fit starts searching from where the last allocation ended and wraps around, instead of always starting at address 0.

**7. What is external fragmentation?**
Free memory is split into separate holes, so a request can fail even when total free memory is enough.

**8. What is internal fragmentation? Does your project have it?**
Wasted space inside an allocated block. No — blocks are split to the exact requested size.

**9. How do you calculate external fragmentation?**
(Total Free − Largest Free Block) / Total Free × 100; 0 when nothing is free.

**10. What is MEMSPLIT?**
Splitting a larger free block into the allocated part and a free remainder.

**11. What is MEMMERGE / coalescing?**
Combining neighbouring free blocks into one after deallocation.

**12. Why must merging be done?**
Without it, memory fills with small adjacent holes and large requests fail.

**13. What is compaction?**
Moving allocated blocks together so all free memory becomes one hole. It removes external fragmentation but is costly.

**14. Which algorithm is best?**
It depends on the workload. Our results show Best Fit gave lower fragmentation in some scenarios, but it can create many tiny holes in others.

**15. What is the time complexity of these algorithms?**
O(n) in the number of blocks for each search.

**16. Why did you use C++ for the engine?**
Close to how OS code is written, fast, and allows explicit control of data structures.

**17. How does the frontend communicate with the backend?**
Through a REST API using JSON over HTTP; `frontend/src/services/memoryApi.ts` is the only file that calls it.

**18. How do you handle invalid input?**
The C++ engine validates IDs, sizes, duplicates and limits and throws `std::invalid_argument`; the server returns HTTP 400 and the UI shows the message.

**19. How did you test the engine?**
Five CTest unit-test programs, plus eight predefined scenarios with expected vs. actual results.

**20. What is the Next Fit pointer in your implementation?**
The end address of the most recent allocation; the next search starts at the block containing that address.
