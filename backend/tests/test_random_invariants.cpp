// Randomized audit: for each algorithm, 1500 random allocate/free operations.
// After every step we check the result against a brute-force definition of the
// algorithm and verify that memory is always consistent.
#include <algorithm>
#include <cmath>
#include <random>
#include <set>
#include "MemoryManager.h"
#include "TestHelpers.h"

// Start address the algorithm SHOULD choose, computed straight from its definition (-1 = none fits).
int referenceStart(Algorithm alg, const std::vector<MemoryBlock>& blocks, int size, int pointer) {
    std::vector<MemoryBlock> fits;
    for (const MemoryBlock& b : blocks) if (b.free && b.size >= size) fits.push_back(b);
    if (fits.empty()) return -1;
    auto lowest = [](const std::vector<MemoryBlock>& v) {
        int best = v[0].start;
        for (const MemoryBlock& b : v) best = std::min(best, b.start);
        return best;
    };
    if (alg == Algorithm::FirstFit) return lowest(fits);
    if (alg == Algorithm::BestFit || alg == Algorithm::WorstFit) {
        int target = fits[0].size;
        for (const MemoryBlock& b : fits)
            target = alg == Algorithm::BestFit ? std::min(target, b.size) : std::max(target, b.size);
        std::vector<MemoryBlock> tied;
        for (const MemoryBlock& b : fits) if (b.size == target) tied.push_back(b);
        return lowest(tied);
    }
    std::vector<MemoryBlock> after;  // Next Fit: first fitting block ending past the pointer, else wrap
    for (const MemoryBlock& b : fits) if (b.end() > pointer) after.push_back(b);
    return after.empty() ? lowest(fits) : lowest(after);
}

void checkInvariants(const MemoryManager& m) {
    const auto& blocks = m.blocks();
    int cursor = 0, freeMem = 0, largest = 0, freeCount = 0;
    std::set<std::string> ids;
    for (size_t i = 0; i < blocks.size(); i++) {
        const MemoryBlock& b = blocks[i];
        CHECK(b.size > 0);
        CHECK(b.start == cursor);                                 // no gaps, no overlaps
        cursor += b.size;
        if (i > 0) CHECK(!(blocks[i - 1].free && b.free));        // merging is complete
        CHECK(ids.insert(b.id).second);                           // unique block ids
        if (b.free) { freeMem += b.size; largest = std::max(largest, b.size); freeCount++; }
        else {
            const Process* p = m.findProcess(b.processId);        // block <-> process agree
            CHECK(p && p->status == ProcessStatus::Allocated && p->start == b.start && p->allocated == b.size);
        }
    }
    CHECK(cursor == m.totalMemory());
    int active = 0;
    for (const Process& p : m.processes()) if (p.status == ProcessStatus::Allocated) active++;
    MemoryStatistics s = m.statistics();
    CHECK(s.activeProcesses == active && s.allocatedBlockCount == active);
    CHECK(s.freeMemory == freeMem && s.largestFreeBlock == largest && s.freeBlockCount == freeCount);
    CHECK(s.freeMemory + s.allocatedMemory == m.totalMemory());
    CHECK(std::fabs(s.externalFragmentation - (freeMem ? 100.0 * (freeMem - largest) / freeMem : 0.0)) < 1e-9);
    const int req = m.successCount() + m.failedCount();
    CHECK(std::fabs(s.successRate - (req ? 100.0 * m.successCount() / req : 0.0)) < 1e-9);
}

int main() {
    for (Algorithm alg : {Algorithm::FirstFit, Algorithm::BestFit, Algorithm::NextFit, Algorithm::WorstFit}) {
        std::mt19937 rng(1234 + static_cast<int>(alg));
        MemoryManager m(1024, alg);
        int n = 0;
        for (int step = 0; step < 1500; step++) {
            std::vector<std::string> active;
            for (const Process& p : m.processes()) if (p.status == ProcessStatus::Allocated) active.push_back(p.id);
            if (!active.empty() && rng() % 100 < 42) {
                m.deallocate(active[rng() % active.size()]);
            } else {
                const int size = 1 + static_cast<int>(rng() % 300);
                const std::vector<MemoryBlock> before = m.blocks();
                const int pointerBefore = m.nextFitPointer();
                const int expected = referenceStart(alg, before, size, pointerBefore);
                const std::string id = "P" + std::to_string(n++);
                m.requestAllocation(id, "", size);
                const Process* p = m.findProcess(id);
                if (expected < 0) {
                    CHECK(p->status == ProcessStatus::Failed);
                    CHECK(m.blocks().size() == before.size());           // failure leaves memory untouched
                    for (size_t i = 0; i < before.size(); i++)
                        CHECK(m.blocks()[i].start == before[i].start && m.blocks()[i].free == before[i].free);
                    CHECK(m.nextFitPointer() == pointerBefore);
                    m.removeProcess(id);
                } else {
                    CHECK(p->status == ProcessStatus::Allocated && p->start == expected);
                    CHECK(m.nextFitPointer() == expected + size);
                }
            }
            if (step % 97 == 0) m.compact();
            checkInvariants(m);
        }
    }
    return finish("test_random_invariants");
}
