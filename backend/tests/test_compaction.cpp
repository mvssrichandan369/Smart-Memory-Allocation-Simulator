// Tests for MEMCOMPACT, the MEMCHK trace, and exact session replay (used by undo/redo).
#include "MemoryManager.h"
#include "TestHelpers.h"

int main() {
    // Fragmented memory: 400 KB free in two 200 KB holes.
    MemoryManager m(1000, Algorithm::FirstFit);
    for (const char* id : {"P1", "P2", "P3", "P4", "P5"}) m.requestAllocation(id, "", 200);
    m.deallocate("P2");
    m.deallocate("P4");
    CHECK(m.statistics().externalFragmentation == 50);

    m.compact();
    const auto& b = m.blocks();
    CHECK(b.size() == 4);
    CHECK(b[0].processId == "P1" && b[0].start == 0);
    CHECK(b[1].processId == "P3" && b[1].start == 200);
    CHECK(b[2].processId == "P5" && b[2].start == 400);
    CHECK(b[3].free && b[3].start == 600 && b[3].size == 400);
    CHECK(m.findProcess("P5")->start == 400);
    CHECK(m.statistics().externalFragmentation == 0);
    m.requestAllocation("P6", "", 300);          // fails before compaction, succeeds after
    CHECK(m.findProcess("P6")->start == 600);

    // MEMCHK trace: First Fit stops at the first fit, Best Fit inspects every block.
    std::vector<MemoryBlock> blocks = {
        {"a", 0, 100, true, ""}, {"b", 100, 50, false, "X"}, {"c", 150, 60, true, ""}, {"d", 210, 300, true, ""},
    };
    CHECK(MemoryOps::memchkTrace(blocks, 55, Algorithm::FirstFit, 0).size() == 1);
    auto bf = MemoryOps::memchkTrace(blocks, 55, Algorithm::BestFit, 0);
    CHECK(bf.size() == 4 && bf[2].chosen && bf[2].blockId == "c");
    auto nf = MemoryOps::memchkTrace(blocks, 400, Algorithm::NextFit, 160);   // no fit: scans c, d, a, b
    CHECK(nf.size() == 4 && nf[0].blockId == "c" && nf[2].blockId == "a");

    // Replay: algorithm switches and compaction reproduce the same memory exactly.
    MemoryManager s(600, Algorithm::FirstFit);
    s.requestAllocation("A", "", 100);
    s.requestAllocation("B", "", 100);
    s.deallocate("A");
    s.setAlgorithm(Algorithm::NextFit);
    s.requestAllocation("C", "", 50);
    s.compact();
    s.setAlgorithm(Algorithm::WorstFit);
    s.requestAllocation("D", "", 30);
    MemoryManager r;
    r.runWorkload(600, s.startAlgorithm(), s.ops());
    CHECK(r.blocks().size() == s.blocks().size());
    for (size_t i = 0; i < r.blocks().size() && i < s.blocks().size(); i++) {
        CHECK(r.blocks()[i].start == s.blocks()[i].start);
        CHECK(r.blocks()[i].size == s.blocks()[i].size);
        CHECK(r.blocks()[i].processId == s.blocks()[i].processId);
    }
    CHECK(r.algorithm() == Algorithm::WorstFit);
    CHECK(r.nextFitPointer() == s.nextFitPointer());
    return finish("test_compaction");
}
