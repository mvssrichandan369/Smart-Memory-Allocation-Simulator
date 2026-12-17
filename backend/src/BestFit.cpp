// BestFit.cpp — choose the SMALLEST free block that can hold the request.
// This leaves the smallest leftover hole. Ties go to the lower address.
#include "AllocationAlgorithms.h"

int bestFit(const std::vector<MemoryBlock>& blocks, int size) {
    int chosen = -1;
    for (int i = 0; i < static_cast<int>(blocks.size()); i++) {
        const MemoryBlock& b = blocks[i];
        if (!b.free || b.size < size) continue;            // not usable
        if (chosen == -1 || b.size < blocks[chosen].size) chosen = i;
    }
    return chosen;
}
