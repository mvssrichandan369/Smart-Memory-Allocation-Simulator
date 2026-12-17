// Tests for Next Fit.
#include "AllocationAlgorithms.h"
#include "MemoryManager.h"
#include "TestHelpers.h"

int main() {
    // Continues after the previous allocation instead of returning to address 0.
    std::vector<WorkloadOp> ops = {
        WorkloadOp::alloc("A", 100), WorkloadOp::alloc("B", 100), WorkloadOp::alloc("C", 100), WorkloadOp::release("A"), WorkloadOp::alloc("D", 50),
    };
    MemoryManager m;
    m.runWorkload(600, Algorithm::NextFit, ops);
    CHECK(m.findProcess("D")->start == 300);
    m.runWorkload(600, Algorithm::FirstFit, ops);
    CHECK(m.findProcess("D")->start == 0);

    // Wrap-around: the pointer is at the end of memory, so the search restarts at 0.
    MemoryManager w(300, Algorithm::NextFit);
    w.requestAllocation("A", "", 100);
    w.requestAllocation("B", "", 200);
    w.deallocate("A");
    w.requestAllocation("C", "", 50);
    CHECK(w.findProcess("C")->start == 0);

    // Direct call: pointer in the middle.
    std::vector<MemoryBlock> blocks = { {"B1", 0, 100, true, ""}, {"B2", 100, 100, false, "X"}, {"B3", 200, 100, true, ""} };
    CHECK(nextFit(blocks, 50, 150) == 2);
    CHECK(nextFit(blocks, 50, 300) == 0);
    return finish("test_next_fit");
}
