cmake_minimum_required(VERSION 3.16)
project(MemoryAllocationEngine CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Core engine: algorithms + memory operations + manager + statistics (no HTTP).
add_library(memory_engine
    src/FirstFit.cpp
    src/BestFit.cpp
    src/NextFit.cpp
    src/WorstFit.cpp
    src/MemoryOperations.cpp
    src/MemoryManager.cpp
    src/Statistics.cpp
    src/BuddyAllocator.cpp
)
target_include_directories(memory_engine PUBLIC include)

# REST API server used by the React frontend.
find_package(Threads REQUIRED)
add_executable(memory_server src/main.cpp)
target_link_libraries(memory_server PRIVATE memory_engine Threads::Threads)
if(WIN32)
    target_link_libraries(memory_server PRIVATE ws2_32)
endif()

# Unit tests (run with: ctest --output-on-failure)
enable_testing()
foreach(test_name test_first_fit test_best_fit test_next_fit test_worst_fit test_memory_operations
                  test_compaction test_buddy test_random_invariants test_edge_cases)
    add_executable(${test_name} tests/${test_name}.cpp)
    target_include_directories(${test_name} PRIVATE tests)
    target_link_libraries(${test_name} PRIVATE memory_engine)
    add_test(NAME ${test_name} COMMAND ${test_name})
endforeach()
