// Tests for First Fit.
#include "AllocationAlgorithms.h"
#include "MemoryManager.h"
#include "TestHelpers.h"

int main() {
    // Free holes: [0-100 used][100-400 free 300][400-600 used][600-750 free 150][750-1000 used]
    std::vector<MemoryBlock> blocks = {
        {"B1", 0, 100, false, "A"}, {"B2", 100, 300, true, ""}, {"B3", 400, 200, false, "C"},
        {"B4", 600, 150, true, ""}, {"B5", 750, 250, false, "E"},
    };
    CHECK(firstFit(blocks, 140) == 1);   // first hole that fits (300 KB @100)
    CHECK(firstFit(blocks, 300) == 1);   // exact fit
    CHECK(firstFit(blocks, 301) == -1);  // nothing large enough

    // Through the manager: three processes placed contiguously from 0.
    MemoryManager m(1000, Algorithm::FirstFit);
    m.requestAllocation("P1", "", 100);
    m.requestAllocation("P2", "", 200);
    m.requestAllocation("P3", "", 300);
    CHECK(m.findProcess("P3")->start == 300);
    CHECK(m.statistics().freeMemory == 400);
    return finish("test_first_fit");
}
