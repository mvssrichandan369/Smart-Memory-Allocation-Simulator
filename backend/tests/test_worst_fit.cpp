// Tests for Worst Fit.
#include "AllocationAlgorithms.h"
#include "MemoryManager.h"
#include "TestHelpers.h"

int main() {
    std::vector<MemoryBlock> blocks = {
        {"B1", 0, 100, true, ""}, {"B2", 100, 300, false, "B"}, {"B3", 400, 500, true, ""},
        {"B4", 900, 100, true, ""},
    };
    CHECK(worstFit(blocks, 50) == 2);    // largest hole: 500 KB @400
    CHECK(worstFit(blocks, 600) == -1);

    // Ties go to the lower address.
    std::vector<MemoryBlock> tie = { {"B1", 0, 200, true, ""}, {"B2", 200, 100, false, "X"}, {"B3", 300, 200, true, ""} };
    CHECK(worstFit(tie, 10) == 0);

    MemoryManager m(1000, Algorithm::WorstFit);
    m.requestAllocation("P1", "", 100);
    CHECK(m.findProcess("P1")->start == 0);
    return finish("test_worst_fit");
}
