// test_edge_cases.cpp — rejects invalid input safely and keeps memory
// invariants intact after every operation, including the failure paths.
#include "BuddyAllocator.h"
#include "MemoryManager.h"
#include "TestHelpers.h"

#include <climits>

namespace {

// The nine memory invariants that must hold after EVERY operation.
void checkInvariants(const MemoryManager& m) {
    const int total = m.totalMemory();
    int sum = 0;
    int prevEnd = 0;
    int allocated = 0;
    for (const MemoryBlock& b : m.blocks()) {
        CHECK(b.size > 0);                          // no zero/negative blocks
        CHECK(b.start == prevEnd);                  // no gaps or overlaps
        CHECK(b.start >= 0 && b.start + b.size <= total); // inside memory range
        if (b.free) {
            CHECK(b.processId.empty());             // free blocks carry no process
        } else {
            CHECK(!b.processId.empty());            // allocated blocks have an owner
            CHECK(m.findProcess(b.processId) != nullptr); // owner exists
            allocated += b.size;
        }
        prevEnd = b.start + b.size;
        sum += b.size;
    }
    CHECK(sum == total);                            // block sizes add up to total
    const MemoryStatistics s = m.statistics();
    CHECK(s.allocatedMemory + s.freeMemory == total);
    CHECK(s.utilization >= 0.0 && s.utilization <= 100.0);
    CHECK(s.allocatedMemory == allocated);
}

// No two adjacent free blocks (merging must have happened).
void checkMerged(const MemoryManager& m) {
    bool prevFree = false;
    for (const MemoryBlock& b : m.blocks()) {
        CHECK(!(prevFree && b.free));
        prevFree = b.free;
    }
}

} // namespace

int main() {
    // --- init validation -------------------------------------------------
    CHECK_THROWS(MemoryManager(0, Algorithm::FirstFit));        // zero memory
    CHECK_THROWS(MemoryManager(-5, Algorithm::FirstFit));       // negative memory
    CHECK_THROWS(MemoryManager(63, Algorithm::FirstFit));       // below minimum
    CHECK_THROWS(MemoryManager(INT_MAX, Algorithm::FirstFit));  // absurdly large

    MemoryManager m(1000, Algorithm::FirstFit);
    checkInvariants(m);

    // --- allocation size validation --------------------------------------
    CHECK_THROWS(m.requestAllocation("P1", "", 0));          // zero size
    CHECK_THROWS(m.requestAllocation("P1", "", -100));       // negative size
    CHECK_THROWS(m.requestAllocation("P1", "", 1001));       // exceeds total
    CHECK_THROWS(m.requestAllocation("P1", "", INT_MAX));    // overflow attempt
    checkInvariants(m);                                      // state untouched
    CHECK(m.statistics().totalRequests == 0);                // nothing counted

    // --- process ID validation -------------------------------------------
    CHECK_THROWS(m.requestAllocation("", "", 10));           // empty id
    CHECK_THROWS(m.requestAllocation("bad id!", "", 10));    // illegal characters
    CHECK_THROWS(m.requestAllocation("this-id-is-far-too-long", "", 10));

    // --- exact fit ---------------------------------------------------------
    m.requestAllocation("A", "", 400);
    m.requestAllocation("B", "", 600);   // exact fit on the remainder
    CHECK(m.statistics().freeMemory == 0);
    CHECK(m.statistics().utilization == 100.0);
    checkInvariants(m);

    // --- memory full -------------------------------------------------------
    m.requestAllocation("C", "", 10);    // must fail, not corrupt
    CHECK(m.statistics().failedAllocations == 1);
    CHECK(m.findProcess("C")->status == ProcessStatus::Failed);
    checkInvariants(m);

    // --- duplicate / invalid process operations ----------------------------
    CHECK_THROWS(m.createProcess("A", "", 50));        // duplicate active id
    CHECK_THROWS(m.deallocate("NOPE"));                // free nonexistent
    CHECK_THROWS(m.allocate("NOPE"));                  // allocate nonexistent
    CHECK_THROWS(m.removeProcess("A"));                // remove while allocated
    m.deallocate("A");
    CHECK_THROWS(m.deallocate("A"));                   // double free
    CHECK_THROWS(m.allocate("A"));                     // allocate released process
    checkInvariants(m);
    checkMerged(m);                                    // A's hole merged with nothing? (B at 400-1000, A at 0-400)
    CHECK(m.blocks().size() == 2);                     // [A free 0-400][B 400-1000]

    // --- reuse of a released id --------------------------------------------
    m.requestAllocation("A", "", 100);   // released id may be reused
    CHECK(m.findProcess("A")->status == ProcessStatus::Allocated);
    checkInvariants(m);

    // --- fragmentation: freed memory exists but no single block fits -------
    MemoryManager f(1000, Algorithm::FirstFit);
    f.requestAllocation("X", "", 300);
    f.requestAllocation("Y", "", 300);
    f.requestAllocation("Z", "", 400);
    f.deallocate("X");
    f.deallocate("Z");
    f.requestAllocation("BIG", "", 800); // 700 KB free, largest 400 -> must fail
    CHECK(f.statistics().failedAllocations == 1);
    CHECK(f.statistics().externalFragmentation > 0.0);
    checkInvariants(f);

    // --- compaction fixes the fragmentation --------------------------------
    f.compact();
    checkInvariants(f);
    checkMerged(f);
    CHECK(f.statistics().largestFreeBlock == 700);
    f.requestAllocation("BIG2", "", 800); // still fails: only 700 free
    CHECK(f.findProcess("BIG2")->status == ProcessStatus::Failed);
    f.requestAllocation("OK", "", 700);   // exact fit now succeeds
    CHECK(f.statistics().freeMemory == 0);
    checkInvariants(f);

    // --- repeated alloc/dealloc churn --------------------------------------
    MemoryManager c(512, Algorithm::NextFit);
    for (int round = 0; round < 20; round++) {
        c.requestAllocation("R1", "", 100);
        c.requestAllocation("R2", "", 100);
        c.requestAllocation("R3", "", 100);
        c.deallocate("R2");
        c.deallocate("R1");
        c.deallocate("R3");
        c.removeProcess("R1");
        c.removeProcess("R2");
        c.removeProcess("R3");
        checkInvariants(c);
        checkMerged(c);
    }
    CHECK(c.statistics().freeMemory == 512); // everything returned each round
    CHECK(c.statistics().utilization <= 100.0);

    // --- invalid algorithm name --------------------------------------------
    CHECK_THROWS(algorithmFromString("magic-fit"));
    CHECK(algorithmFromString("first-fit") == Algorithm::FirstFit);
    CHECK(algorithmFromString("worst-fit") == Algorithm::WorstFit);

    // --- buddy system edge cases -------------------------------------------
    CHECK_THROWS(BuddyAllocator(1000, 16));      // total not a power of two
    CHECK_THROWS(BuddyAllocator(1024, 0));       // zero min block
    CHECK_THROWS(BuddyAllocator(1024, 24));      // min block not a power of two
    BuddyAllocator bud(1024, 16);
    CHECK_THROWS(bud.allocate("P", 0));          // zero size
    CHECK_THROWS(bud.allocate("P", -5));         // negative size
    CHECK(bud.allocate("P", 2048) == false);     // larger than total -> clean failure
    CHECK(bud.failedCount() == 1);
    CHECK(bud.allocate("A", 100));               // rounds to 128
    CHECK(bud.allocate("B", 900) == false);      // needs 1024, A holds 128 -> fails
    CHECK(bud.failedCount() == 2);
    CHECK_THROWS(bud.allocate("A", 50));         // duplicate id
    CHECK_THROWS(bud.release("GHOST"));          // free nonexistent
    bud.release("A");
    CHECK_THROWS(bud.release("A"));              // double free
    // after releasing everything the buddies merge back into one block
    CHECK(bud.blocks().size() == 1);
    CHECK(bud.blocks()[0].free && bud.blocks()[0].size == 1024);

    return finish("test_edge_cases");
}
