// TestHelpers.h — a tiny CHECK macro so tests need no external framework.
#pragma once
#include <cstdlib>
#include <iostream>

inline int g_failures = 0;

#define CHECK(cond)                                                             \
    do {                                                                        \
        if (!(cond)) {                                                          \
            std::cerr << "FAILED: " #cond " (" << __FILE__ << ":" << __LINE__ << ")\n"; \
            g_failures++;                                                       \
        }                                                                       \
    } while (0)

#define CHECK_THROWS(expr)                                                      \
    do {                                                                        \
        bool thrown = false;                                                    \
        try { expr; } catch (...) { thrown = true; }                            \
        CHECK(thrown);                                                          \
    } while (0)

inline int finish(const char* name) {
    if (g_failures == 0) std::cout << name << ": all checks passed\n";
    return g_failures == 0 ? EXIT_SUCCESS : EXIT_FAILURE;
}
