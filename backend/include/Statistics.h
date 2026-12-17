// Statistics.h
// ----------------------------------------------------------------------------
// Performance metrics computed from the current memory layout.
//   Memory Utilization      = Allocated / Total × 100
//   Allocation Success Rate = Successful / Total Requests × 100
//   External Fragmentation  = (Total Free − Largest Free Block) / Total Free × 100
// Every formula returns 0 when its denominator is 0.
// ----------------------------------------------------------------------------
#pragma once

#include <vector>
#include "MemoryBlock.h"

struct MemoryStatistics {
    int totalMemory = 0;
    int allocatedMemory = 0;
    int freeMemory = 0;
    double utilization = 0;
    int freeBlockCount = 0;
    int allocatedBlockCount = 0;
    int largestFreeBlock = 0;
    double externalFragmentation = 0;
    int activeProcesses = 0;
    int totalRequests = 0;
    int successfulAllocations = 0;
    int failedAllocations = 0;
    double successRate = 0;
    double failureRate = 0;
};

// part / whole × 100, or 0 when whole is 0.
double percent(double part, double whole);

// (totalFree − largestFree) / totalFree × 100, or 0 when nothing is free.
double externalFragmentation(int totalFree, int largestFree);

MemoryStatistics computeStatistics(const std::vector<MemoryBlock>& blocks, int totalMemory,
                                   int successfulAllocations, int failedAllocations, int activeProcesses);
