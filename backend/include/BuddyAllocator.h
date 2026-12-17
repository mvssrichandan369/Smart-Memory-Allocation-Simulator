// BuddyAllocator.h
// ----------------------------------------------------------------------------
// Buddy system allocator.
//  - Total memory is a power of two.
//  - A request is rounded UP to the next power of two (at least minBlock).
//  - The smallest free block that fits is halved repeatedly ("buddies")
//    until it has exactly the needed size.
//  - On free, a block merges with its buddy (address = start XOR size)
//    whenever the buddy is free and the same size, repeatedly.
// Rounding up causes INTERNAL fragmentation, which this class reports.
// ----------------------------------------------------------------------------
#pragma once

#include <string>
#include <vector>
#include "MemoryBlock.h"

struct BuddyBlock {
    int start = 0;
    int size = 0;          // power of two
    bool free = true;
    std::string processId;
    int requested = 0;     // KB actually requested (<= size)
};

struct BuddyStatistics {
    int totalMemory = 0;
    int allocatedMemory = 0;       // sum of allocated block sizes
    int requestedMemory = 0;       // sum of requested sizes
    int internalFragmentation = 0; // allocated - requested
    double internalFragmentationPct = 0;
    int freeMemory = 0;
    int largestFreeBlock = 0;
    double externalFragmentation = 0;
    double utilization = 0;        // requested / total
};

bool isPowerOfTwo(int n);
int nextPowerOfTwo(int n);

class BuddyAllocator {
public:
    BuddyAllocator(int totalMemory = 1024, int minBlock = 16);

    void initialize(int totalMemory, int minBlock);
    // Returns false (and logs FAIL) when no block is large enough; throws on invalid input.
    bool allocate(const std::string& processId, int size);
    void release(const std::string& processId);

    BuddyStatistics statistics() const;
    int totalMemory() const { return totalMemory_; }
    int minBlock() const { return minBlock_; }
    int successCount() const { return success_; }
    int failedCount() const { return failed_; }
    const std::vector<BuddyBlock>& blocks() const { return blocks_; }
    const std::vector<HistoryEntry>& history() const { return history_; }

private:
    int totalMemory_ = 0;
    int minBlock_ = 16;
    int success_ = 0;
    int failed_ = 0;
    std::vector<BuddyBlock> blocks_;   // always in address order
    std::vector<HistoryEntry> history_;

    void log(const std::string& type, const std::string& status, const std::string& message,
             const std::string& processId = "", std::optional<int> size = std::nullopt);
};
