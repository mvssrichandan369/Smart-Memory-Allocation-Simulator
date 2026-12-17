// MemoryOperations.cpp — the five basic memory operations.
// Each one does exactly one job so it can be tested on its own.
#include "AllocationAlgorithms.h"
#include "MemoryManager.h"

namespace MemoryOps {

// MEMCHK — ask the selected algorithm for a suitable block.
int memchk(const std::vector<MemoryBlock>& blocks, int size, Algorithm algorithm, int pointer) {
    return selectBlock(algorithm, blocks, size, pointer);
}

// MEMSPLIT — [ 300 KB free ] + request 100 KB  ->  [ 100 KB ][ 200 KB free ]
bool memsplit(std::vector<MemoryBlock>& blocks, int index, int size, const std::string& remainderId) {
    MemoryBlock& block = blocks[index];
    if (block.size == size) return false; // exact fit, nothing to split

    MemoryBlock remainder;
    remainder.id = remainderId;
    remainder.start = block.start + size;
    remainder.size = block.size - size;
    remainder.free = true;

    block.size = size;
    blocks.insert(blocks.begin() + index + 1, remainder);
    return true;
}

// MEMALLOC — give the block to the process.
void memalloc(std::vector<MemoryBlock>& blocks, int index, const std::string& processId) {
    blocks[index].free = false;
    blocks[index].processId = processId;
}

// MEMFREE — return the process's block(s) to the free pool.
int memfree(std::vector<MemoryBlock>& blocks, const std::string& processId) {
    int released = 0;
    for (MemoryBlock& b : blocks) {
        if (!b.free && b.processId == processId) {
            b.free = true;
            b.processId.clear();
            released += b.size;
        }
    }
    return released;
}

// MEMMERGE — [ free ][ free ][ used ]  ->  [ free (combined) ][ used ]
int memmerge(std::vector<MemoryBlock>& blocks) {
    int merges = 0;
    std::vector<MemoryBlock> merged;
    for (const MemoryBlock& b : blocks) {
        if (!merged.empty() && merged.back().free && b.free) {
            merged.back().size += b.size;  // absorb into the previous free block
            merges++;
        } else {
            merged.push_back(b);
        }
    }
    blocks = merged;
    return merges;
}

// Trace of MEMCHK for the step-by-step view.
std::vector<ScanStep> memchkTrace(const std::vector<MemoryBlock>& blocks, int size, Algorithm algorithm, int pointer) {
    const int chosen = memchk(blocks, size, algorithm, pointer);
    const int n = static_cast<int>(blocks.size());
    const int begin = algorithm == Algorithm::NextFit ? nextFitStart(blocks, pointer) : 0;
    const bool stopAtFirst = algorithm == Algorithm::FirstFit || algorithm == Algorithm::NextFit;
    std::vector<ScanStep> steps;
    for (int k = 0; k < n; k++) {
        const int i = (begin + k) % n;
        const MemoryBlock& b = blocks[i];
        ScanStep s;
        s.blockId = b.id; s.start = b.start; s.size = b.size; s.free = b.free;
        s.fits = b.free && b.size >= size;
        s.chosen = (i == chosen);
        steps.push_back(s);
        if (stopAtFirst && i == chosen) break;
    }
    return steps;
}

// MEMCOMPACT — [A][free][B][free]  ->  [A][B][free (all)]
int memcompact(std::vector<MemoryBlock>& blocks, int totalMemory, const std::string& freeId) {
    std::vector<MemoryBlock> out;
    int address = 0;
    int moved = 0;
    for (const MemoryBlock& b : blocks) {
        if (b.free) continue;
        MemoryBlock copy = b;
        if (copy.start != address) moved++;
        copy.start = address;
        address += copy.size;
        out.push_back(copy);
    }
    if (address < totalMemory) out.push_back(MemoryBlock{ freeId, address, totalMemory - address, true, "" });
    blocks = out;
    return moved;
}

} // namespace MemoryOps
