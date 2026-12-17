// BuddyAllocator.cpp — see BuddyAllocator.h for how the buddy system works.
#include "BuddyAllocator.h"
#include "Statistics.h"

#include <algorithm>
#include <chrono>
#include <regex>
#include <stdexcept>

bool isPowerOfTwo(int n) { return n > 0 && (n & (n - 1)) == 0; }

int nextPowerOfTwo(int n) {
    int p = 1;
    while (p < n) p *= 2;
    return p;
}

BuddyAllocator::BuddyAllocator(int totalMemory, int minBlock) { initialize(totalMemory, minBlock); }

void BuddyAllocator::log(const std::string& type, const std::string& status, const std::string& message,
                         const std::string& processId, std::optional<int> size) {
    using namespace std::chrono;
    HistoryEntry e;
    e.id = static_cast<int>(history_.size()) + 1;
    e.time = duration_cast<milliseconds>(system_clock::now().time_since_epoch()).count();
    e.type = type; e.status = status; e.processId = processId; e.size = size; e.message = message;
    history_.push_back(e);
}

void BuddyAllocator::initialize(int totalMemory, int minBlock) {
    if (!isPowerOfTwo(totalMemory) || totalMemory < 64 || totalMemory > 1048576)
        throw std::invalid_argument("Buddy memory must be a power of two between 64 KB and 1048576 KB.");
    if (!isPowerOfTwo(minBlock) || minBlock > totalMemory)
        throw std::invalid_argument("Minimum block must be a power of two no larger than total memory.");
    totalMemory_ = totalMemory;
    minBlock_ = minBlock;
    success_ = failed_ = 0;
    blocks_ = { BuddyBlock{ 0, totalMemory, true, "", 0 } };
    history_.clear();
    log("CONFIG", "info", "Buddy memory " + std::to_string(totalMemory) + " KB, minimum block " + std::to_string(minBlock) + " KB", "", totalMemory);
}

bool BuddyAllocator::allocate(const std::string& processId, int size) {
    static const std::regex pattern("^[A-Za-z0-9_-]{1,12}$");
    if (!std::regex_match(processId, pattern))
        throw std::invalid_argument("Process ID must be 1-12 characters: letters, digits, - or _.");
    if (size <= 0) throw std::invalid_argument("Requested memory must be a positive whole number of KB.");
    for (const BuddyBlock& b : blocks_)
        if (!b.free && b.processId == processId) throw std::invalid_argument("Process " + processId + " is already allocated.");

    const int need = std::max(minBlock_, nextPowerOfTwo(size));

    // Smallest free block >= need (ties -> lower address).
    int index = -1;
    for (int i = 0; i < static_cast<int>(blocks_.size()); i++) {
        const BuddyBlock& b = blocks_[i];
        if (b.free && b.size >= need && (index == -1 || b.size < blocks_[index].size)) index = i;
    }
    if (index < 0) {
        failed_++;
        log("FAIL", "failure", "No free block >= " + std::to_string(need) + " KB for " + processId + " (" +
            std::to_string(size) + " KB rounded up to " + std::to_string(need) + " KB)", processId, size);
        return false;
    }

    // Halve until the block is exactly `need`; the left half is kept, the right half becomes its free buddy.
    while (blocks_[index].size > need) {
        BuddyBlock left = blocks_[index];
        const int half = left.size / 2;
        left.size = half;
        BuddyBlock right{ left.start + half, half, true, "", 0 };
        blocks_[index] = left;
        blocks_.insert(blocks_.begin() + index + 1, right);
        log("MEMSPLIT", "info", "Split " + std::to_string(half * 2) + " KB block @" + std::to_string(left.start) +
            " into two " + std::to_string(half) + " KB buddies", processId);
    }
    BuddyBlock& b = blocks_[index];
    b.free = false; b.processId = processId; b.requested = size;
    success_++;
    log("MEMALLOC", "success", "Allocated " + std::to_string(need) + " KB block @" + std::to_string(b.start) + " to " + processId +
        " (requested " + std::to_string(size) + " KB, internal waste " + std::to_string(need - size) + " KB)", processId, size);
    return true;
}

void BuddyAllocator::release(const std::string& processId) {
    int index = -1;
    for (int i = 0; i < static_cast<int>(blocks_.size()); i++)
        if (!blocks_[i].free && blocks_[i].processId == processId) { index = i; break; }
    if (index < 0) throw std::invalid_argument("Process " + processId + " is not currently allocated.");

    BuddyBlock& b = blocks_[index];
    b.free = true; b.processId.clear(); b.requested = 0;
    log("MEMFREE", "success", "Released " + std::to_string(b.size) + " KB block @" + std::to_string(b.start), processId, b.size);

    // Keep merging with the buddy while it is free and the same size.
    while (blocks_[index].size < totalMemory_) {
        const BuddyBlock cur = blocks_[index];
        const int buddyStart = cur.start ^ cur.size;
        int j = -1;
        for (int k = 0; k < static_cast<int>(blocks_.size()); k++)
            if (blocks_[k].start == buddyStart && blocks_[k].size == cur.size && blocks_[k].free) { j = k; break; }
        if (j < 0) break;
        const int lo = std::min(index, j);
        BuddyBlock merged{ std::min(cur.start, buddyStart), cur.size * 2, true, "", 0 };
        blocks_.erase(blocks_.begin() + lo, blocks_.begin() + lo + 2);
        blocks_.insert(blocks_.begin() + lo, merged);
        log("MEMMERGE", "info", "Merged buddies @" + std::to_string(cur.start) + " and @" + std::to_string(buddyStart) +
            " into " + std::to_string(merged.size) + " KB block @" + std::to_string(merged.start), processId);
        index = lo;
    }
}

BuddyStatistics BuddyAllocator::statistics() const {
    BuddyStatistics s;
    s.totalMemory = totalMemory_;
    for (const BuddyBlock& b : blocks_) {
        if (b.free) { s.freeMemory += b.size; s.largestFreeBlock = std::max(s.largestFreeBlock, b.size); }
        else { s.allocatedMemory += b.size; s.requestedMemory += b.requested; }
    }
    s.internalFragmentation = s.allocatedMemory - s.requestedMemory;
    s.internalFragmentationPct = percent(s.internalFragmentation, s.allocatedMemory);
    s.externalFragmentation = externalFragmentation(s.freeMemory, s.largestFreeBlock);
    s.utilization = percent(s.requestedMemory, totalMemory_);
    return s;
}
