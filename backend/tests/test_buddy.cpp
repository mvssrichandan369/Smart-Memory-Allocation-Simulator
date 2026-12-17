// Tests for the buddy system allocator.
#include <random>
#include "BuddyAllocator.h"
#include "TestHelpers.h"

int main() {
    // 100 KB rounds up to 128 KB; memory splits 1024 -> 512 -> 256 -> 128.
    BuddyAllocator b(1024, 16);
    CHECK(b.allocate("A", 100));
    CHECK(b.blocks().size() == 4);
    CHECK(b.blocks()[0].start == 0 && b.blocks()[0].size == 128 && !b.blocks()[0].free);
    CHECK(b.blocks()[1].start == 128 && b.blocks()[1].size == 128 && b.blocks()[1].free);
    CHECK(b.blocks()[3].start == 512 && b.blocks()[3].size == 512);
    BuddyStatistics s = b.statistics();
    CHECK(s.allocatedMemory == 128 && s.requestedMemory == 100 && s.internalFragmentation == 28 && s.freeMemory == 896);

    // Minimum block size applies.
    CHECK(b.allocate("B", 5));
    CHECK(b.blocks()[1].processId == "B" && b.blocks()[1].size == 16 && b.blocks()[1].start == 128);

    // Free everything: buddies merge back into one block.
    BuddyAllocator m(256, 16);
    m.allocate("A", 30); m.allocate("B", 30); m.allocate("C", 60);
    m.release("B"); m.release("A"); m.release("C");
    CHECK(m.blocks().size() == 1 && m.blocks()[0].size == 256 && m.blocks()[0].free);

    // A failed request leaves memory unchanged.
    BuddyAllocator f(128, 16);
    CHECK(f.allocate("A", 65));                 // takes the whole 128 KB
    CHECK(!f.allocate("B", 1));
    CHECK(f.blocks().size() == 1 && f.failedCount() == 1);

    // Validation.
    CHECK_THROWS(BuddyAllocator(1000, 16));     // not a power of two
    CHECK_THROWS(f.allocate("A", 10));          // duplicate active ID
    CHECK_THROWS(f.release("nobody"));

    // Randomized: blocks tile memory, are aligned to their size, and free buddies are always merged.
    std::mt19937 rng(7);
    BuddyAllocator r(1024, 8);
    for (int i = 0; i < 400; i++) {
        std::vector<std::string> used;
        for (const BuddyBlock& x : r.blocks()) if (!x.free) used.push_back(x.processId);
        if (!used.empty() && rng() % 100 < 45) r.release(used[rng() % used.size()]);
        else r.allocate("Q" + std::to_string(i), 1 + static_cast<int>(rng() % 200));
        int cursor = 0;
        for (const BuddyBlock& x : r.blocks()) {
            CHECK(x.start == cursor);
            CHECK(x.start % x.size == 0);
            cursor += x.size;
            if (x.free && x.size < 1024) {
                for (const BuddyBlock& y : r.blocks())
                    if (y.start == (x.start ^ x.size) && y.size == x.size) CHECK(!y.free);
            }
        }
        CHECK(cursor == 1024);
    }
    return finish("test_buddy");
}
