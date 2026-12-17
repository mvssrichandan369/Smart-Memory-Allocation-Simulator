// NextFit.cpp — continue searching from where the previous allocation ended.
// `pointer` is the address just after the last allocated block. We start at
// the block that contains that address and wrap around to block 0 if needed.
#include "AllocationAlgorithms.h"

int nextFitStart(const std::vector<MemoryBlock>& blocks, int pointer) {
    // First block that ends after the pointer; if none, wrap to the start.
    for (int i = 0; i < static_cast<int>(blocks.size()); i++) {
        if (blocks[i].end() > pointer) return i;
    }
    return 0;
}

int nextFit(const std::vector<MemoryBlock>& blocks, int size, int pointer) {
    const int n = static_cast<int>(blocks.size());
    if (n == 0) return -1;
    const int startIndex = nextFitStart(blocks, pointer);

    // Visit every block exactly once, starting at startIndex.
    for (int k = 0; k < n; k++) {
        int i = (startIndex + k) % n;
        if (blocks[i].free && blocks[i].size >= size) return i;
    }
    return -1;
}
