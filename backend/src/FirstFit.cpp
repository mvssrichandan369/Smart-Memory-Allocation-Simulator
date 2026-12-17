// FirstFit.cpp — scan from address 0 and take the first free block that fits.
#include "AllocationAlgorithms.h"

int firstFit(const std::vector<MemoryBlock>& blocks, int size) {
    for (int i = 0; i < static_cast<int>(blocks.size()); i++) {
        if (blocks[i].free && blocks[i].size >= size) return i;
    }
    return -1; // no free block is large enough
}
