// Statistics.cpp — performance metrics. See Statistics.h for the formulas.
#include "Statistics.h"
#include <algorithm>

double percent(double part, double whole) {
    return whole > 0 ? (part / whole) * 100.0 : 0.0;
}

double externalFragmentation(int totalFree, int largestFree) {
    if (totalFree <= 0) return 0.0;
    return static_cast<double>(totalFree - largestFree) / totalFree * 100.0;
}

MemoryStatistics computeStatistics(const std::vector<MemoryBlock>& blocks, int totalMemory,
                                   int successfulAllocations, int failedAllocations, int activeProcesses) {
    MemoryStatistics s;
    s.totalMemory = totalMemory;
    for (const MemoryBlock& b : blocks) {
        if (b.free) {
            s.freeMemory += b.size;
            s.freeBlockCount++;
            s.largestFreeBlock = std::max(s.largestFreeBlock, b.size);
        } else {
            s.allocatedMemory += b.size;
            s.allocatedBlockCount++;
        }
    }
    s.utilization = percent(s.allocatedMemory, totalMemory);
    s.externalFragmentation = externalFragmentation(s.freeMemory, s.largestFreeBlock);
    s.activeProcesses = activeProcesses;
    s.successfulAllocations = successfulAllocations;
    s.failedAllocations = failedAllocations;
    s.totalRequests = successfulAllocations + failedAllocations;
    s.successRate = percent(successfulAllocations, s.totalRequests);
    s.failureRate = percent(failedAllocations, s.totalRequests);
    return s;
}
