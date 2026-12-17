// AllocationAlgorithms.h
// ----------------------------------------------------------------------------
// Each algorithm looks at the list of blocks (in address order) and returns
// the INDEX of the free block it would choose for a request of `size` KB,
// or -1 when no free block is large enough. The algorithms only choose;
// they never modify memory. Splitting/allocating is done by MemoryOperations.
// ----------------------------------------------------------------------------
#pragma once

#include <vector>
#include "MemoryBlock.h"

// First Fit: first free block (lowest address) that is large enough.
int firstFit(const std::vector<MemoryBlock>& blocks, int size);

// Best Fit: smallest free block that is large enough (ties -> lower address).
int bestFit(const std::vector<MemoryBlock>& blocks, int size);

// Next Fit: like First Fit, but starts at the block containing `pointer`
// (the address right after the previous allocation) and wraps around.
int nextFit(const std::vector<MemoryBlock>& blocks, int size, int pointer);

// Index of the block where a Next Fit scan begins (block containing `pointer`, or 0 to wrap).
int nextFitStart(const std::vector<MemoryBlock>& blocks, int pointer);

// Worst Fit: largest free block that is large enough (ties -> lower address).
int worstFit(const std::vector<MemoryBlock>& blocks, int size);

// Dispatch to the right algorithm.
inline int selectBlock(Algorithm algorithm, const std::vector<MemoryBlock>& blocks, int size, int pointer) {
    switch (algorithm) {
        case Algorithm::FirstFit: return firstFit(blocks, size);
        case Algorithm::BestFit:  return bestFit(blocks, size);
        case Algorithm::NextFit:  return nextFit(blocks, size, pointer);
        case Algorithm::WorstFit: return worstFit(blocks, size);
    }
    return -1;
}
