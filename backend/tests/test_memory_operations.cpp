// Tests for MEMSPLIT, MEMALLOC, MEMFREE, MEMMERGE, statistics and validation.
#include "MemoryManager.h"
#include "Statistics.h"
#include "TestHelpers.h"

int main() {
    // MEMSPLIT + MEMALLOC
    std::vector<MemoryBlock> blocks = { {"B1", 0, 300, true, ""} };
    CHECK(MemoryOps::memsplit(blocks, 0, 100, "B2") == true);
    CHECK(blocks.size() == 2 && blocks[1].start == 100 && blocks[1].size == 200 && blocks[1].free);
    MemoryOps::memalloc(blocks, 0, "P1");
    CHECK(!blocks[0].free && blocks[0].processId == "P1");
    CHECK(MemoryOps::memsplit(blocks, 1, 200, "B3") == false); // exact fit: no split

    // MEMFREE + MEMMERGE
    CHECK(MemoryOps::memfree(blocks, "P1") == 100);
    CHECK(MemoryOps::memmerge(blocks) == 1);
    CHECK(blocks.size() == 1 && blocks[0].size == 300);

    // Formulas and zero denominators
    CHECK(percent(5, 0) == 0);
    CHECK(externalFragmentation(0, 0) == 0);
    CHECK(externalFragmentation(400, 200) == 50);

    // External fragmentation scenario: 400 KB free in two holes, 300 KB request fails.
    MemoryManager m(1000, Algorithm::FirstFit);
    for (const char* id : {"P1", "P2", "P3", "P4", "P5"}) m.requestAllocation(id, "", 200);
    m.deallocate("P2");
    m.deallocate("P4");
    m.requestAllocation("P6", "", 300);
    MemoryStatistics s = m.statistics();
    CHECK(m.findProcess("P6")->status == ProcessStatus::Failed);
    CHECK(s.externalFragmentation == 50);
    CHECK(s.successfulAllocations == 5 && s.failedAllocations == 1);

    // Deallocation merges neighbours back into one block.
    MemoryManager g(800, Algorithm::FirstFit);
    g.requestAllocation("A", "", 200); g.requestAllocation("B", "", 200); g.requestAllocation("C", "", 200);
    g.deallocate("A"); g.deallocate("B"); g.deallocate("C");
    CHECK(g.blocks().size() == 1 && g.blocks()[0].size == 800 && g.blocks()[0].free);

    // Validation
    CHECK_THROWS(g.requestAllocation("A!", "", 10));        // bad ID
    CHECK_THROWS(g.requestAllocation("Z", "", 0));          // bad size
    CHECK_THROWS(g.requestAllocation("Z", "", 900));        // larger than memory
    g.requestAllocation("Z", "", 10);
    CHECK_THROWS(g.requestAllocation("Z", "", 10));         // duplicate active ID
    CHECK_THROWS(g.deallocate("nobody"));
    CHECK_THROWS(MemoryManager(10, Algorithm::FirstFit));   // memory too small
    return finish("test_memory_operations");
}
