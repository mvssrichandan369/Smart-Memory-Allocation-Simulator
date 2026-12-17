// Tests for Best Fit.
#include "AllocationAlgorithms.h"
#include "MemoryManager.h"
#include "TestHelpers.h"

int main() {
    std::vector<MemoryBlock> blocks = {
        {"B1", 0, 100, false, "A"}, {"B2", 100, 300, true, ""}, {"B3", 400, 200, false, "C"},
        {"B4", 600, 150, true, ""}, {"B5", 750, 250, false, "E"},
    };
    CHECK(bestFit(blocks, 140) == 3);   // smallest hole that fits: 150 KB @600
    CHECK(bestFit(blocks, 200) == 1);   // only the 300 KB hole fits
    CHECK(bestFit(blocks, 400) == -1);

    // Scenario "Best Fit comparison": X should land at address 600.
    std::vector<WorkloadOp> ops = {
        WorkloadOp::alloc("A", 100), WorkloadOp::alloc("B", 300), WorkloadOp::alloc("C", 200), WorkloadOp::alloc("D", 150), WorkloadOp::alloc("E", 250),
        WorkloadOp::release("B"), WorkloadOp::release("D"), WorkloadOp::alloc("X", 140),
    };
    MemoryManager m;
    m.runWorkload(1000, Algorithm::BestFit, ops);
    CHECK(m.findProcess("X")->start == 600);
    m.runWorkload(1000, Algorithm::FirstFit, ops);
    CHECK(m.findProcess("X")->start == 100);
    return finish("test_best_fit");
}
